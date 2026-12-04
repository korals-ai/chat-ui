import type { useQueryClient } from "@tanstack/react-query";

import { locale, t } from "@/i18n";
import { api, isConflictError } from "@/lib/api";
import { basenameOf, insertAttachment } from "@/lib/chatInsert";
import { downloadFile } from "@/lib/downloadFile";
import { logger } from "@/lib/log";
import { invalidateFoldersOf } from "@/lib/workspaceFolders";
import type { FileNode } from "@/types";

import { getAvailableFolders, joinPath } from "./explorerTree";
import type { RowMenuActions } from "./ExplorerRowMenu";
import { formatBytes } from "./viewers/previewLimits";

const log = logger("explorer");

type EntryActions = Pick<
  RowMenuActions,
  | "onTogglePin"
  | "onShare"
  | "onAddToChat"
  | "onNewFile"
  | "onDownload"
  | "onMove"
  | "availableFolders"
  | "onSetFolderColor"
>;

export function entryMenuActions({
  path,
  isDir,
  file,
  isPinned,
  queryClient,
  onShareFile,
  onNewFileIn,
  availableFolders,
}: {
  path: string;
  isDir: boolean;
  file: FileNode | undefined;
  isPinned: boolean;
  queryClient: ReturnType<typeof useQueryClient>;
  onShareFile: (file: FileNode) => void;
  onNewFileIn: (parentPath: string) => void;
  availableFolders: string[];
}): EntryActions {
  return {
    onTogglePin: async () => {
      try {
        await api.setPin(path, !isPinned);
        queryClient.invalidateQueries({ queryKey: ["pins"] });
      } catch (err) {
        log.error("Failed to toggle pin:", err);
        alert(
          t(isPinned ? "filesUnpinFailed" : "filesPinFailed", {
            error: err instanceof Error ? err.message : String(err),
          }),
        );
      }
    },
    onShare: () =>
      onShareFile(
        file ?? {
          path,
          name: basenameOf(path),
          is_dir: true,
          size: 0,
          modified_at: 0,
        },
      ),
    onAddToChat: () =>
      insertAttachment({ path, name: basenameOf(path), isDir }),
    onNewFile: () => onNewFileIn(path),
    onDownload: async () => {
      try {
        await downloadFile(path, basenameOf(path));
      } catch (error) {
        log.error("Download failed:", error);
      }
    },
    onMove: async (targetFolder) => {
      const newPath = joinPath(targetFolder, basenameOf(path));
      try {
        await api.movePath(path, newPath);
        void invalidateFoldersOf(queryClient, [path, newPath]);
      } catch (err) {
        if (isConflictError(err)) {
          alert(t("filesPathAlreadyExists", { path: newPath }));
        } else {
          alert(
            t("filesMoveFailed", {
              message: err instanceof Error ? err.message : String(err),
            }),
          );
        }
      }
    },
    availableFolders: getAvailableFolders(availableFolders, path, isDir),
    onSetFolderColor: isDir
      ? async (color) => {
          try {
            await api.setFolderColor(path, color);
            queryClient.invalidateQueries({ queryKey: ["folderColors"] });
          } catch (err) {
            log.error("Failed to set folder color:", err);
            alert(
              t("filesFolderColorFailed", {
                error: err instanceof Error ? err.message : String(err),
              }),
            );
          }
        }
      : undefined,
  };
}

export function fileMeta(file: { size: number; modified_at: number }): string {
  const parts: string[] = [];
  if (file.size > 0) parts.push(formatBytes(file.size));
  if (file.modified_at > 0)
    parts.push(new Date(file.modified_at * 1000).toLocaleDateString(locale()));
  return parts.join(" · ");
}
