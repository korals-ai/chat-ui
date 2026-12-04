import { useId, useState } from "react";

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
import { t } from "@/i18n";
import { api } from "@/lib/api";
import {
  SKILL_FILE,
  skillFilePath,
  skillNameProblem,
  skillTemplate,
} from "@/lib/skills";
import type { FileNode } from "@/types";

export function NewSkillDialog({
  open,
  files,
  onClose,
  onCreated,
}: {
  open: boolean;
  files: readonly FileNode[];
  onClose: () => void;
  onCreated: (file: FileNode) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  const [createdAsBefore, createdAsAfter] = t("filesWillBeCreatedAs").split(
    "{path}",
  );

  const trimmedName = name.trim();
  const nameProblem = trimmedName ? skillNameProblem(trimmedName, files) : null;
  const valid =
    trimmedName.length > 0 && nameProblem === null && description.trim() !== "";

  const reset = () => {
    setName("");
    setDescription("");
    setError(null);
    setBusy(false);
  };

  const close = () => {
    reset();
    onClose();
  };

  const create = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    const file = new File(
      [skillTemplate(trimmedName, description)],
      SKILL_FILE,
      {
        type: "text/markdown",
      },
    );
    try {
      const { written, skipped } = await api.uploadFiles([
        { file, path: skillFilePath(trimmedName) },
      ]);
      const first = written[0];
      if (skipped.length > 0 || !first) {
        setError(t("filesNewSkillExists", { name: trimmedName }));
        setBusy(false);
        return;
      }
      reset();
      onCreated(first);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("filesNewSkill")}</DialogTitle>
          <DialogDescription>{t("filesNewSkillDescription")}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <label
            className="mb-1 block text-xs font-medium text-[var(--color-text-dim)]"
            htmlFor={`${id}-name`}
          >
            {t("filesNameLabel")}
          </label>
          <Input
            id={`${id}-name`}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder={t("filesNewSkillNamePlaceholder")}
            autoFocus
            autoComplete="off"
            spellCheck={false}
          />
          {nameProblem && (
            <p role="alert" className="mt-1 text-xs text-red-500">
              {nameProblem}
            </p>
          )}
          <label
            className="mt-3 mb-1 block text-xs font-medium text-[var(--color-text-dim)]"
            htmlFor={`${id}-description`}
          >
            {t("filesNewSkillWhenLabel")}
          </label>
          <Input
            id={`${id}-description`}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setError(null);
            }}
            placeholder={t("filesNewSkillWhenPlaceholder")}
          />
          {valid && (
            <p className="mt-3 text-xs text-[var(--color-text-dim)]">
              {createdAsBefore}
              <span className="font-medium text-[var(--color-text)]">
                {`skills/${trimmedName}/${SKILL_FILE}`}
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
            <Button type="button" variant="ghost" onClick={close}>
              {t("filesCancel")}
            </Button>
            <Button type="submit" disabled={!valid || busy}>
              {busy ? t("filesCreating") : t("filesCreateSkill")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
