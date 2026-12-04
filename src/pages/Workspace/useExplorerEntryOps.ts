import { useCallback } from "react";

import { t } from "@/i18n";
import { api, isConflictError } from "@/lib/api";
import { deleteEntries } from "@/lib/deleteEntries";
import { isFixedEntry } from "@/lib/skills";

import { joinPath, parentOf, type ArbNode, type Pending } from "./explorerTree";

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

// The Files panel's writes: create, rename, move and delete an entry. Each
// one reports a failure in an alert and then re-lists the folders it
// touched. A fixed entry (a team root, a read-only skill) is never renamed,
// moved or moved into.
export function useExplorerEntryOps({
  invalidate,
  isFixedPath,
}: {
  invalidate: (paths: readonly string[]) => Promise<void>;
  isFixedPath: (path: string) => boolean;
}) {
  const createEntry = useCallback(
    async (targetPath: string, type: Pending["type"]) => {
      try {
        if (type === "internal") {
          await api.createFolder(targetPath);
        } else {
          await api.createEmptyFile(targetPath);
        }
      } catch (err) {
        if (
          err &&
          typeof err === "object" &&
          "code" in err &&
          err.code === "EXISTS"
        ) {
          alert(t("filesAlreadyExists", { path: targetPath }));
        } else if (isConflictError(err)) {
          alert(t("filesAlreadyExists", { path: targetPath }));
        } else {
          alert(messageOf(err));
        }
      } finally {
        void invalidate([targetPath]);
      }
    },
    [invalidate],
  );

  const renameEntry = useCallback(
    async (from: string, currentName: string, newName: string) => {
      if (!newName || newName === currentName) return;
      if (isFixedPath(from)) return;
      const to = joinPath(parentOf(from), newName);
      try {
        await api.movePath(from, to);
      } catch (err) {
        if (isConflictError(err)) {
          alert(t("filesAlreadyExists", { path: to }));
        } else {
          alert(messageOf(err));
        }
      }
      void invalidate([from, to]);
    },
    [invalidate, isFixedPath],
  );

  const moveEntry = useCallback(
    async (fromPath: string, toParent: string, name: string) => {
      const to = joinPath(toParent, name);
      if (fromPath === to) return;
      if (to === fromPath || to.startsWith(fromPath + "/")) return;
      if (isFixedPath(fromPath) || isFixedPath(toParent)) return;
      try {
        await api.movePath(fromPath, to);
      } catch (err) {
        if (isConflictError(err)) {
          alert(t("filesMoveExists", { path: to }));
        } else {
          alert(t("filesMoveFailed", { message: messageOf(err) }));
        }
      }
      void invalidate([fromPath, to]);
    },
    [invalidate, isFixedPath],
  );

  const deleteNodes = useCallback(
    async (nodes: ArbNode[]) => {
      const targets = nodes
        .filter((n) => !isFixedEntry(n.path, n.file))
        .map((n) => ({ path: n.path, isDir: n.isDir }));
      await deleteEntries(targets, {
        deleteFile: api.deleteFile,
        deleteFolder: api.deleteFolder,
        confirmFolder: (path) =>
          confirm(t("filesDeleteFolderConfirm", { path })),
        onError: (message) => alert(t("filesDeleteFailed", { message })),
        invalidate: () => void invalidate(targets.map((target) => target.path)),
      });
    },
    [invalidate],
  );

  return { createEntry, renameEntry, moveEntry, deleteNodes };
}
