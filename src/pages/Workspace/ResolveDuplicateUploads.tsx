import { useEffect, useId, useState } from "react";
import { Check, Eye } from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { t } from "@/i18n";
import { openFileInViewer } from "@/lib/openFileBus";

import type { DuplicateUpload } from "./uploadConflicts";

export type DuplicateChoice =
  | { kind: "use-existing"; existingPath: string }
  | { kind: "keep-both" };

interface RowState {
  existingPath: string;
  status: "pending" | "committing" | "done" | "error";
  error?: string;
}

interface Row extends RowState {
  duplicate: DuplicateUpload;
}

function initialState(duplicate: DuplicateUpload): RowState {
  return { existingPath: duplicate.existingPaths[0], status: "pending" };
}

function friendlyError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (/403/.test(message)) return t("filesDuplicateNoPermission");
  return t("filesDuplicateUseExistingFailed", { message });
}

interface Props {
  duplicates: DuplicateUpload[];
  onResolve: (
    duplicate: DuplicateUpload,
    choice: DuplicateChoice,
  ) => Promise<void>;
  onDone: () => void;
}

export default function ResolveDuplicateUploads({
  duplicates,
  onResolve,
  onDone,
}: Props) {
  const [states, setStates] = useState<Record<string, RowState>>({});
  const rows: Row[] = duplicates.map((duplicate) => ({
    duplicate,
    ...(states[duplicate.written.path] ?? initialState(duplicate)),
  }));
  const patchRow = (target: Row, patch: Partial<RowState>) =>
    setStates((prev) => {
      const key = target.duplicate.written.path;
      return {
        ...prev,
        [key]: { ...(prev[key] ?? initialState(target.duplicate)), ...patch },
      };
    });

  const allDone = rows.length > 0 && rows.every((r) => r.status === "done");
  useEffect(() => {
    if (allDone) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allDone]);

  const commitRow = async (row: Row, choice: DuplicateChoice) => {
    patchRow(row, { status: "committing", error: undefined });
    try {
      await onResolve(row.duplicate, choice);
      patchRow(row, { status: "done" });
    } catch (err) {
      patchRow(row, { status: "error", error: friendlyError(err) });
    }
  };

  const keepRemaining = () => {
    for (const row of rows) {
      if (row.status === "pending" || row.status === "error") {
        void commitRow(row, { kind: "keep-both" });
      }
    }
  };

  const [peeking, setPeeking] = useState(false);
  const peek = (path: string) => {
    if (openFileInViewer(path)) setPeeking(true);
  };

  const single = rows.length === 1;
  const soleRow = single ? rows[0] : undefined;

  return (
    <Dialog open onOpenChange={(open) => !open && keepRemaining()}>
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
              ? t("filesDuplicateTitleOne", {
                  path: soleRow.duplicate.written.path,
                })
              : t("filesDuplicateTitleMany", { n: rows.length })}
          </DialogTitle>
          <p className="text-xs text-[var(--color-text-dim)]">
            {t(soleRow ? "filesDuplicateHintOne" : "filesDuplicateHintMany")}
          </p>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          {rows.map((row) => (
            <DuplicateRow
              key={row.duplicate.written.path}
              row={row}
              showRowActions={!single}
              onChange={(patch) => patchRow(row, patch)}
              onChoose={(choice) => commitRow(row, choice)}
              onPeek={peek}
            />
          ))}
        </div>

        <DialogFooter>
          {soleRow ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={soleRow.status === "committing"}
                onClick={() => commitRow(soleRow, { kind: "keep-both" })}
              >
                {t("filesKeepBoth")}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={soleRow.status === "committing"}
                onClick={() =>
                  commitRow(soleRow, {
                    kind: "use-existing",
                    existingPath: soleRow.existingPath,
                  })
                }
              >
                {soleRow.status === "committing"
                  ? t("filesUsingExisting")
                  : t("filesUseExisting")}
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={keepRemaining}
              >
                {t("filesKeepAll")}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!allDone}
                onClick={onDone}
              >
                {t("filesContinue")}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DuplicateRow({
  row,
  showRowActions,
  onChange,
  onChoose,
  onPeek,
}: {
  row: Row;
  showRowActions: boolean;
  onChange: (patch: Partial<RowState>) => void;
  onChoose: (choice: DuplicateChoice) => void;
  onPeek: (path: string) => void;
}) {
  const selectId = useId();
  const { written, existingPaths } = row.duplicate;

  if (row.status === "done") {
    return (
      <div className="rounded-lg border border-[var(--color-success)] px-3 py-2.5">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
          <span className="truncate">{written.path}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[var(--color-border)] px-3 py-2.5">
      <div className="mb-2 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPeek(written.path)}
          title={t("filesDuplicateOpenUploaded", { path: written.path })}
          className="truncate text-sm font-medium text-[var(--color-accent)] underline-offset-2 hover:underline"
        >
          {written.path}
        </button>
      </div>

      <div className="rounded-lg border border-dashed border-[var(--color-border)] px-2 py-1.5 text-caption text-[var(--color-text-dim)]">
        <span className="mb-1 block text-caption font-bold uppercase tracking-wide">
          {t("filesDuplicateSameContentAs")}
        </span>
        {existingPaths.length === 1 ? (
          <span className="flex items-center justify-between gap-2">
            <span className="truncate font-medium text-[var(--color-text)]">
              {row.existingPath}
            </span>
            <button
              type="button"
              onClick={() => onPeek(row.existingPath)}
              aria-label={t("filesOpenExisting", { path: row.existingPath })}
              className="flex shrink-0 items-center gap-1 font-medium text-[var(--color-accent)] underline-offset-2 hover:underline"
            >
              <Eye className="h-3 w-3" />
              {t("filesOpen")}
            </button>
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <label htmlFor={selectId} className="sr-only">
              {t("filesDuplicateExistingCopy")}
            </label>
            <select
              id={selectId}
              className="h-8 min-w-0 flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-sm text-[var(--color-text)]"
              value={row.existingPath}
              onChange={(e) => onChange({ existingPath: e.target.value })}
            >
              {existingPaths.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onPeek(row.existingPath)}
              aria-label={t("filesOpenExisting", { path: row.existingPath })}
              className="flex shrink-0 items-center gap-1 font-medium text-[var(--color-accent)] underline-offset-2 hover:underline"
            >
              <Eye className="h-3 w-3" />
              {t("filesOpen")}
            </button>
          </span>
        )}
      </div>

      {row.error && (
        <p className="mt-2 rounded-md bg-red-500/10 px-2.5 py-1.5 text-caption text-red-500">
          {row.error}
        </p>
      )}

      {showRowActions && (
        <div className="mt-2.5 flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={row.status === "committing"}
            onClick={() => onChoose({ kind: "keep-both" })}
          >
            {t("filesKeepBoth")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={row.status === "committing"}
            onClick={() =>
              onChoose({ kind: "use-existing", existingPath: row.existingPath })
            }
          >
            {row.status === "committing"
              ? t("filesUsingExisting")
              : t("filesUseExisting")}
          </Button>
        </div>
      )}
    </div>
  );
}
