import { useId, useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { t, type MessageKey } from "@/i18n";
import { api, isConflictError } from "@/lib/api";
import {
  BLANK_DOCX_BASE64,
  BLANK_XLSX_BASE64,
  decodeBase64,
} from "@/lib/blankOfficeFiles";
import type { FileNode } from "@/types";

import { joinPath } from "./explorerTree";

interface FileKind {
  ext: string | null;
  label: MessageKey;
  description: MessageKey;
}

const FILE_KINDS: FileKind[] = [
  {
    ext: ".md",
    label: "filesKindDocument",
    description: "filesKindDocumentHint",
  },
  { ext: ".docx", label: "filesKindWord", description: "filesKindWordHint" },
  {
    ext: ".xlsx",
    label: "filesKindSpreadsheet",
    description: "filesKindSpreadsheetHint",
  },
  { ext: ".csv", label: "filesKindCsv", description: "filesKindCsvHint" },
  { ext: ".txt", label: "filesKindText", description: "filesKindTextHint" },
  { ext: null, label: "filesKindOther", description: "filesKindOtherHint" },
];

const BLANK_OFFICE: Record<string, { b64: string; mime: string }> = {
  ".xlsx": {
    b64: BLANK_XLSX_BASE64,
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  },
  ".docx": {
    b64: BLANK_DOCX_BASE64,
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
};

function splitKnownExt(raw: string): { stem: string; ext: string | null } {
  const match = /\.[A-Za-z0-9]+$/.exec(raw);
  const typed = match?.[0]?.toLowerCase() ?? null;
  const known = typed && FILE_KINDS.some((k) => k.ext === typed) ? typed : null;
  return known
    ? { stem: raw.slice(0, raw.length - known.length), ext: known }
    : { stem: raw, ext: null };
}

export function NewFileDialog({
  parentPath,
  onClose,
  onCreated,
}: {
  parentPath: string | null;
  onClose: () => void;
  onCreated: (file: FileNode) => void;
}) {
  const [name, setName] = useState("");
  const [ext, setExt] = useState<string | null>(".md");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const groupId = useId();
  const [createdAsBefore, createdAsAfter] = t("filesWillBeCreatedAs").split(
    "{path}",
  );

  const finalName = useMemo(() => {
    const trimmed = name.trim();
    if (!trimmed) return "";
    if (ext === null) return trimmed;
    return splitKnownExt(trimmed).stem.replace(/\.+$/, "") + ext;
  }, [name, ext]);
  const valid = finalName.length > 0 && !finalName.includes("/");

  const reset = () => {
    setName("");
    setExt(".md");
    setError(null);
    setBusy(false);
  };

  const handleNameChange = (raw: string) => {
    setName(raw);
    setError(null);
    const typed = splitKnownExt(raw.trim()).ext;
    if (typed) setExt(typed);
  };

  const create = async () => {
    if (!valid || busy || parentPath === null) return;
    setBusy(true);
    setError(null);
    const path = joinPath(parentPath, finalName);
    try {
      let created: FileNode;
      const blank = BLANK_OFFICE[splitKnownExt(finalName).ext ?? ""];
      if (blank) {
        const file = new File([decodeBase64(blank.b64)], finalName, {
          type: blank.mime,
        });
        const { written, skipped } = await api.uploadFiles([{ file, path }]);
        const first = written[0];
        if (skipped.length > 0 || !first) {
          setError(t("filesNewFileExists", { name: finalName }));
          setBusy(false);
          return;
        }
        created = first;
      } else {
        created = await api.createEmptyFile(path);
      }
      reset();
      onCreated(created);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const exists =
        (typeof err === "object" &&
          err !== null &&
          "code" in err &&
          err.code === "EXISTS") ||
        isConflictError(err);
      setError(exists ? t("filesNewFileExists", { name: finalName }) : msg);
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={parentPath !== null}
      onOpenChange={(open) => {
        if (!open) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("newFile")}</DialogTitle>
          <DialogDescription>{t("filesNewFileDescription")}</DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <label
            className="mb-1 block text-xs font-medium text-[var(--color-text-dim)]"
            htmlFor={`${groupId}-name`}
          >
            {t("filesNameLabel")}
          </label>
          <Input
            id={`${groupId}-name`}
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder={t("filesNewFileNamePlaceholder")}
            autoFocus
          />

          <fieldset className="mt-4">
            <legend className="mb-1.5 text-xs font-medium text-[var(--color-text-dim)]">
              {t("filesNewFileKindLabel")}
            </legend>
            <div className="flex flex-col gap-1">
              {FILE_KINDS.map((kind) => {
                const selected = ext === kind.ext;
                return (
                  <label
                    key={kind.label}
                    className={
                      "flex cursor-pointer items-baseline gap-2 rounded-lg border px-3 py-2 transition-colors " +
                      (selected
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)]/5"
                        : "border-[var(--color-border)] hover:bg-[var(--color-surface-2)]")
                    }
                  >
                    <input
                      type="radio"
                      name={`${groupId}-kind`}
                      className="sr-only"
                      checked={selected}
                      onChange={() => {
                        setExt(kind.ext);
                        setError(null);
                      }}
                    />
                    <span className="text-sm font-medium text-[var(--color-text)]">
                      {t(kind.label)}
                    </span>
                    {kind.ext && (
                      <span className="text-xs text-[var(--color-text-dim)]">
                        {kind.ext}
                      </span>
                    )}
                    <span className="ms-auto max-w-[55%] text-end text-xs text-[var(--color-text-dim)]">
                      {t(kind.description)}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {valid && (
            <p className="mt-3 text-xs text-[var(--color-text-dim)]">
              {createdAsBefore}
              <span className="font-medium text-[var(--color-text)]">
                {joinPath(parentPath ?? "", finalName)}
              </span>
              {createdAsAfter}
            </p>
          )}
          {error && (
            <p role="alert" className="mt-3 text-xs text-red-500">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                reset();
                onClose();
              }}
            >
              {t("filesCancel")}
            </Button>
            <Button type="submit" disabled={!valid || busy}>
              {busy ? t("filesCreating") : t("filesCreateFile")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
