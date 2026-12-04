import { useId, useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { t, withNodes } from "@/i18n";
import { api } from "@/lib/api";
import type { Chat } from "@/types";

import { normalizeName } from "./chatName";

const EXAMPLE_NAME = "acme-project/draft";

interface Props {
  chat: Chat | null;
  onOpenChange: (open: boolean) => void;
  onUpdated: (chat: Chat) => void;
}

export default function RenameChatDialog({
  chat,
  onOpenChange,
  onUpdated,
}: Props) {
  return (
    <Dialog open={chat !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("shellRenameChat")}</DialogTitle>
        </DialogHeader>
        {chat && (
          <RenameForm
            key={chat.id}
            chat={chat}
            onCancel={() => onOpenChange(false)}
            onSubmit={async (name) => {
              const updated = await api.updateChat(chat.id, { name });
              onUpdated(updated);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RenameForm({
  chat,
  onCancel,
  onSubmit,
}: {
  chat: Chat;
  onCancel: () => void;
  onSubmit: (name: string) => Promise<void>;
}) {
  const nameId = useId();
  const [name, setName] = useState(chat.name);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const cleaned = useMemo(() => normalizeName(name), [name]);
  const canSubmit = cleaned.valid && cleaned.value !== chat.name && !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cleaned.valid) {
      setError(cleaned.error ?? t("shellRenameNameRequired"));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(cleaned.value);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={nameId}
          className="text-xs font-medium text-[var(--color-text)]"
        >
          {t("shellRenameName")}
        </label>
        <Input
          id={nameId}
          autoFocus
          dir="auto"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("shellRenamePlaceholder", { example: EXAMPLE_NAME })}
          aria-invalid={error ? "true" : undefined}
        />
        <p className="text-caption text-[var(--color-text-dim)]">
          {withNodes(t("shellRenameFolderHint"), {
            slash: (
              <code className="rounded bg-[var(--color-surface-2)] px-1">
                /
              </code>
            ),
            example: <em>{EXAMPLE_NAME}</em>,
          })}
        </p>
      </div>

      {error && (
        <p className="rounded-md bg-red-500/10 px-2.5 py-1.5 text-caption text-red-500">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={submitting}
        >
          {t("shellCancel")}
        </Button>
        <Button type="submit" size="sm" disabled={!canSubmit}>
          {submitting ? t("shellSaving") : t("shellSave")}
        </Button>
      </DialogFooter>
    </form>
  );
}
