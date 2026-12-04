import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { api, type UploadFile as PendingUpload } from "@/lib/api";
import { maxUploadSizeMb } from "@/lib/runtimeConfig";
import { partitionBySize } from "@/lib/upload";
import {
  cachedFolder,
  folderOf,
  freshEntries,
  invalidateFoldersOf,
  loadedEntries,
  searchedFolders,
} from "@/lib/workspaceFolders";
import type { FileNode } from "@/types";

import ResolveDuplicateUploads, {
  type DuplicateChoice,
} from "./ResolveDuplicateUploads";
import ResolveUploadConflicts, {
  type ConflictAction,
} from "./ResolveUploadConflicts";
import {
  splitConflicts,
  splitDuplicates,
  type DuplicateUpload,
  type UploadConflict,
} from "./uploadConflicts";

export const WRITE_FAILED_NOTICE =
  "Upload failed — any file you were replacing was not changed. Please try again.";

function reportUploadError(err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  if (/413/.test(msg)) {
    alert(
      `Upload rejected — one or more files exceeded the ${maxUploadSizeMb()} MB limit.`,
    );
  } else if (/^500\b/.test(msg)) {
    alert(WRITE_FAILED_NOTICE);
  } else {
    alert(`Upload failed: ${msg}`);
  }
}

function reportOversize(oversize: PendingUpload[], maxMb: number): void {
  const lines = oversize.map((u) => {
    const mb = Math.max(1, Math.ceil(u.file.size / (1024 * 1024)));
    return `• ${u.file.name} (${mb} MB)`;
  });
  const lead =
    oversize.length > 1
      ? "These files are too large to upload"
      : "This file is too large to upload";
  alert(`${lead} (max ${maxMb} MB):\n\n${lines.join("\n")}`);
}

export function useResolvableUpload(onWritten: (nodes: FileNode[]) => void) {
  const queryClient = useQueryClient();
  const [isPending, setIsPending] = useState(false);
  const [conflicts, setConflicts] = useState<UploadConflict[] | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateUpload[] | null>(null);
  const [conflictTree, setConflictTree] = useState<FileNode[]>([]);

  const invalidate = useCallback(
    (paths: readonly string[]) => invalidateFoldersOf(queryClient, paths),
    [queryClient],
  );

  const deliverWritten = useCallback(
    async (written: FileNode[], reported: Record<string, string[]>) => {
      const reportedPaths = written.flatMap((n) => reported[n.path] ?? []);
      const visible = reportedPaths.length
        ? await freshEntries(queryClient, reportedPaths.map(folderOf))
        : [];
      const { clean, duplicates: found } = splitDuplicates(
        written,
        reported,
        visible,
      );
      if (clean.length) onWritten(clean);
      if (found.length) setDuplicates((prev) => [...(prev ?? []), ...found]);
    },
    [queryClient, onWritten],
  );

  const resolveRaceConflicts = useCallback(
    async (
      paths: string[],
      uploads: PendingUpload[],
    ): Promise<UploadConflict[]> => {
      const fresh = await freshEntries(queryClient, paths.map(folderOf));
      const fileByPath = new Map(uploads.map((u) => [u.path, u.file]));
      const out: UploadConflict[] = [];
      for (const path of paths) {
        const existing = fresh.find((n) => n.path === path && !n.is_dir);
        const file = fileByPath.get(path);
        if (existing && file) out.push({ file, path, existing });
      }
      return out;
    },
    [queryClient],
  );

  const mutate = useCallback(
    (uploads: PendingUpload[]) => {
      if (!uploads.length) return;
      const maxMb = maxUploadSizeMb();
      const { withinLimit, oversize } = partitionBySize(
        uploads,
        maxMb * 1024 * 1024,
      );
      if (oversize.length) reportOversize(oversize, maxMb);
      if (!withinLimit.length) return;
      setIsPending(true);
      void (async () => {
        try {
          // Every target folder as it is now: one never listed is fetched,
          // never taken as holding no file to replace.
          const targets = await freshEntries(
            queryClient,
            withinLimit.map((u) => folderOf(u.path)),
          );
          setConflictTree(targets);
          const { conflicts: preflightConflicts, clear } = splitConflicts(
            withinLimit,
            targets,
          );

          let raceConflicts: UploadConflict[] = [];
          if (clear.length) {
            const res = await api.uploadFiles(clear);
            if (res.written.length) {
              void invalidate(res.written.map((n) => n.path));
              await deliverWritten(res.written, res.duplicates);
            }
            if (res.skipped.length) {
              raceConflicts = await resolveRaceConflicts(res.skipped, clear);
            }
          }

          const allConflicts = [...preflightConflicts, ...raceConflicts];
          if (allConflicts.length) setConflicts(allConflicts);
        } catch (err) {
          reportUploadError(err);
        } finally {
          setIsPending(false);
        }
      })();
    },
    [queryClient, invalidate, deliverWritten, resolveRaceConflicts],
  );

  const findFile = useCallback(
    async (path: string): Promise<FileNode | undefined> => {
      const isTarget = (n: FileNode) => n.path === path && !n.is_dir;
      const cached = cachedFolder(queryClient, folderOf(path))?.entries.find(
        isTarget,
      );
      if (cached) return cached;
      const fresh = await freshEntries(queryClient, [folderOf(path)]);
      return fresh.find(isTarget);
    },
    [queryClient],
  );

  const commit = useCallback(
    async (
      conflict: UploadConflict,
      action: ConflictAction,
    ): Promise<FileNode> => {
      if (action.kind === "use-existing") {
        const existing = await findFile(conflict.path);
        if (!existing) {
          throw new Error(`${conflict.path} is no longer in your files`);
        }
        onWritten([existing]);
        return existing;
      }
      const path = action.kind === "replace" ? conflict.path : action.path;
      const res = await api.uploadFiles(
        [{ file: conflict.file, path }],
        action.kind === "replace"
          ? { overwrite: true, ifMtime: conflict.existing.modified_at }
          : undefined,
      );
      const node = res.written[0];
      if (res.skipped.length > 0 || !node) {
        throw new Error(
          `${path} also already exists — try a different name or folder.`,
        );
      }
      void invalidate([node.path]);
      await deliverWritten([node], res.duplicates);
      return node;
    },
    [findFile, onWritten, invalidate, deliverWritten],
  );

  const resolveDuplicate = useCallback(
    async (dup: DuplicateUpload, choice: DuplicateChoice): Promise<void> => {
      if (choice.kind === "keep-both") {
        onWritten([dup.written]);
        return;
      }
      const existing = await findFile(choice.existingPath);
      if (!existing) {
        throw new Error(`${choice.existingPath} is no longer in your files`);
      }
      await api.deleteFile(dup.written.path);
      void invalidate([dup.written.path]);
      onWritten([existing]);
    },
    [findFile, invalidate, onWritten],
  );

  // The dialog suggests a free name beside each conflict and offers the
  // folders listed so far and those the file-link search found as places
  // to move it.
  const tree = conflicts
    ? [
        ...conflictTree,
        ...loadedEntries(queryClient),
        ...searchedFolders(queryClient),
      ]
    : conflictTree;
  const conflictDialog = conflicts ? (
    <ResolveUploadConflicts
      conflicts={conflicts}
      tree={tree}
      onCancel={() => setConflicts(null)}
      onCommit={commit}
      onDone={() => setConflicts(null)}
    />
  ) : duplicates ? (
    <ResolveDuplicateUploads
      duplicates={duplicates}
      onResolve={resolveDuplicate}
      onDone={() => setDuplicates(null)}
    />
  ) : null;

  return { isPending, mutate, conflictDialog };
}
