import { useEffect, useId, useState } from "react";
import {
  Check,
  Eye,
  FileCheck,
  Folder,
  PencilLine,
  Repeat,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { t, type MessageKey } from "@/i18n";
import { openFileInViewer } from "@/lib/openFileBus";
import { cn } from "@/lib/utils";
import type { FileNode } from "@/types";

import {
  foldersFor,
  moveToFolder,
  suggestRenamedPath,
  type UploadConflict,
} from "./uploadConflicts";

export type ConflictAction =
  | { kind: "rename"; path: string }
  | { kind: "move"; path: string }
  | { kind: "use-existing" }
  | { kind: "replace" };

const TAB_LABEL: Record<ConflictAction["kind"], MessageKey> = {
  rename: "filesRename",
  move: "filesConflictTabMove",
  "use-existing": "filesUseExisting",
  replace: "filesConflictTabReplace",
};
const ACTION_LABEL: Record<ConflictAction["kind"], MessageKey> = {
  rename: "filesConflictActionRename",
  move: "filesConflictActionMove",
  "use-existing": "filesConflictActionUseExisting",
  replace: "filesConflictActionReplace",
};
const TAB_ICON = {
  rename: PencilLine,
  move: Folder,
  "use-existing": FileCheck,
  replace: Repeat,
};
const TABS = ["rename", "move", "use-existing", "replace"] as const;

interface Row {
  conflict: UploadConflict;
  activeTab: ConflictAction["kind"];
  renameValue: string;
  folder: string | null;
  newFolder: boolean;
  newFolderName: string;
  replaceConfirm: string;
  status: "pending" | "committing" | "done" | "error";
  error?: string;
}

function initialRow(conflict: UploadConflict, tree: FileNode[]): Row {
  return {
    conflict,
    activeTab: "rename",
    renameValue: suggestRenamedPath(conflict.path, tree),
    folder: null,
    newFolder: false,
    newFolderName: "",
    replaceConfirm: "",
    status: "pending",
  };
}

function actionFor(row: Row): ConflictAction | null {
  const { conflict } = row;
  if (row.activeTab === "rename") {
    const v = row.renameValue.trim();
    return v && v !== conflict.path ? { kind: "rename", path: v } : null;
  }
  if (row.activeTab === "move") {
    if (row.newFolder) {
      const name = row.newFolderName.trim();
      return name
        ? { kind: "move", path: moveToFolder(conflict.path, name) }
        : null;
    }
    return row.folder === null
      ? null
      : { kind: "move", path: moveToFolder(conflict.path, row.folder) };
  }
  if (row.activeTab === "use-existing") return { kind: "use-existing" };
  return row.replaceConfirm.trim() === conflict.path
    ? { kind: "replace" }
    : null;
}

function friendlyError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (/412/.test(message)) return t("filesConflictChanged");
  if (/403/.test(message)) return t("filesConflictNoPermission");
  return t("filesConflictUploadFailed", { message });
}

interface Props {
  conflicts: UploadConflict[];
  tree: FileNode[];
  onCancel: () => void;
  onCommit: (
    conflict: UploadConflict,
    action: ConflictAction,
  ) => Promise<FileNode>;
  onDone: () => void;
}

export default function ResolveUploadConflicts({
  conflicts,
  tree,
  onCancel,
  onCommit,
  onDone,
}: Props) {
  const [rows, setRows] = useState<Row[]>(() =>
    conflicts.map((c) => initialRow(c, tree)),
  );
  const patchRow = (target: Row, patch: Partial<Row>) =>
    setRows((prev) =>
      prev.map((r) =>
        r.conflict.path === target.conflict.path ? { ...r, ...patch } : r,
      ),
    );

  const allDone = rows.length > 0 && rows.every((r) => r.status === "done");
  useEffect(() => {
    if (allDone) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allDone]);

  const commitRow = async (row: Row) => {
    const action = actionFor(row);
    if (!action) return;
    patchRow(row, { status: "committing", error: undefined });
    try {
      await onCommit(row.conflict, action);
      patchRow(row, { status: "done" });
    } catch (err) {
      patchRow(row, { status: "error", error: friendlyError(err) });
    }
  };

  const [peeking, setPeeking] = useState(false);
  const peekExisting = (path: string) => {
    if (openFileInViewer(path)) setPeeking(true);
  };

  const single = rows.length === 1;
  const soleRow = single ? rows[0] : undefined;

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent
        className="max-w-md"
        hideClose
        overlayClassName={
          peeking ? "bg-black/15 backdrop-blur-none" : undefined
        }
      >
        <DialogHeader>
          <DialogTitle>
            {soleRow
              ? t("filesConflictTitleOne", { path: soleRow.conflict.path })
              : t("filesConflictTitleMany", { n: conflicts.length })}
          </DialogTitle>
          <p className="text-xs text-[var(--color-text-dim)]">
            {t(soleRow ? "filesConflictHintOne" : "filesConflictHintMany")}
          </p>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          {rows.map((row) => (
            <ConflictRow
              key={row.conflict.path}
              tree={tree}
              row={row}
              showRowActions={!single}
              onChange={(patch) => patchRow(row, patch)}
              onCommit={() => commitRow(row)}
              onPeek={() => peekExisting(row.conflict.path)}
            />
          ))}
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            {t("filesCancel")}
          </Button>
          {soleRow ? (
            <Button
              type="button"
              size="sm"
              variant={
                soleRow.activeTab === "replace" ? "destructive" : "default"
              }
              disabled={!actionFor(soleRow) || soleRow.status === "committing"}
              onClick={() => commitRow(soleRow)}
            >
              {soleRow.status === "committing"
                ? t("filesUploading")
                : t(ACTION_LABEL[soleRow.activeTab])}
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={!allDone}
              onClick={onDone}
            >
              {t("filesContinue")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ConflictRow({
  tree,
  row,
  showRowActions,
  onChange,
  onCommit,
  onPeek,
}: {
  tree: FileNode[];
  row: Row;
  showRowActions: boolean;
  onChange: (patch: Partial<Row>) => void;
  onCommit: () => void;
  onPeek: () => void;
}) {
  const renameId = useId();
  const folderId = useId();
  const newFolderId = useId();
  const confirmId = useId();
  const { conflict } = row;

  if (row.status === "done") {
    return (
      <div className="rounded-lg border border-[var(--color-success)] px-3 py-2.5">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
          <span className="truncate">{conflict.path}</span>
        </div>
      </div>
    );
  }

  const action = actionFor(row);
  const folders = foldersFor(tree, conflict.path);

  return (
    <div className="rounded-lg border border-[var(--color-border)] px-3 py-2.5">
      <div className="mb-2 flex items-center gap-2">
        <button
          type="button"
          onClick={onPeek}
          title={t("filesConflictOpenExisting", { path: conflict.path })}
          className="truncate text-sm font-medium text-[var(--color-accent)] underline-offset-2 hover:underline"
        >
          {conflict.path}
        </button>
      </div>

      <div className="mb-2.5 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-dashed border-[var(--color-border)] px-2 py-1.5 text-caption text-[var(--color-text-dim)]">
          <span className="mb-1 block text-caption font-bold uppercase tracking-wide">
            {t("filesConflictAlreadyHere")}
          </span>
          <span className="flex items-center justify-between gap-2">
            <span className="font-medium tabular-nums text-[var(--color-text)]">
              {formatBytes(conflict.existing.size)}
            </span>
            <button
              type="button"
              onClick={onPeek}
              aria-label={t("filesOpenExisting", { path: conflict.path })}
              className="flex items-center gap-1 font-medium text-[var(--color-accent)] underline-offset-2 hover:underline"
            >
              <Eye className="h-3 w-3" />
              {t("filesOpen")}
            </button>
          </span>
        </div>
        <div className="rounded-lg border border-dashed border-[var(--color-border)] px-2 py-1.5 text-caption text-[var(--color-text-dim)]">
          <span className="mb-1 block text-caption font-bold uppercase tracking-wide text-[var(--color-accent)]">
            {t("filesConflictYoureUploading")}
          </span>
          <span className="font-medium tabular-nums text-[var(--color-text)]">
            {formatBytes(conflict.file.size)}
          </span>
        </div>
      </div>

      <div className="mb-2.5 flex gap-1 border-b border-[var(--color-border)]">
        {TABS.map((tab) => {
          const Icon = TAB_ICON[tab];
          const active = row.activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => onChange({ activeTab: tab, error: undefined })}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 border-b-2 border-transparent pb-2 text-xs font-medium text-[var(--color-text-dim)]",
                active &&
                  (tab === "replace"
                    ? "border-[var(--color-destructive)] text-[var(--color-destructive)]"
                    : "border-[var(--color-accent)] text-[var(--color-accent)]"),
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t(TAB_LABEL[tab])}
            </button>
          );
        })}
      </div>

      {row.activeTab === "rename" && (
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={renameId}
            className="text-caption font-bold uppercase tracking-wide text-[var(--color-text-dim)]"
          >
            {t("filesConflictNewName")}
          </label>
          <Input
            id={renameId}
            value={row.renameValue}
            onChange={(e) => onChange({ renameValue: e.target.value })}
          />
        </div>
      )}

      {row.activeTab === "move" && (
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={folderId}
            className="text-caption font-bold uppercase tracking-wide text-[var(--color-text-dim)]"
          >
            {t("filesConflictDestinationFolder")}
          </label>
          <select
            id={folderId}
            className="h-9 rounded-md border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-sm"
            value={row.newFolder ? "__new" : (row.folder ?? "")}
            onChange={(e) => {
              if (e.target.value === "__new")
                onChange({ newFolder: true, folder: null });
              else onChange({ newFolder: false, folder: e.target.value });
            }}
          >
            <option value="" disabled={row.folder === null && !row.newFolder}>
              {t("filesConflictChooseFolder")}
            </option>
            {folders.map((f) => (
              <option key={f || "__root"} value={f}>
                {f === "" ? t("filesConflictRootFolder") : f}
              </option>
            ))}
            <option value="__new">{t("filesConflictNewFolderOption")}</option>
          </select>
          {row.newFolder && (
            <Input
              id={newFolderId}
              placeholder={t("filesConflictNewFolderPlaceholder")}
              value={row.newFolderName}
              onChange={(e) => onChange({ newFolderName: e.target.value })}
              autoFocus
            />
          )}
        </div>
      )}

      {row.activeTab === "use-existing" && (
        <p className="text-[12px] text-[var(--color-text-dim)]">
          {t("filesConflictUseExistingHint", { path: conflict.path })}
        </p>
      )}

      {row.activeTab === "replace" && (
        <div className="flex flex-col gap-1.5">
          <p className="text-[12px] text-[var(--color-destructive)]">
            {t("filesConflictReplaceWarning", { path: conflict.path })}
          </p>
          <Input
            id={confirmId}
            value={row.replaceConfirm}
            placeholder={conflict.path}
            onChange={(e) => onChange({ replaceConfirm: e.target.value })}
            className="border-[var(--color-destructive)]"
          />
        </div>
      )}

      {row.error && (
        <p className="mt-2 rounded-md bg-red-500/10 px-2.5 py-1.5 text-caption text-red-500">
          {row.error}
        </p>
      )}

      {showRowActions && (
        <div className="mt-2.5 flex justify-end">
          <Button
            type="button"
            size="sm"
            variant={row.activeTab === "replace" ? "destructive" : "default"}
            disabled={!action || row.status === "committing"}
            onClick={onCommit}
          >
            {row.status === "committing"
              ? t("filesUploading")
              : t(ACTION_LABEL[row.activeTab])}
          </Button>
        </div>
      )}
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
