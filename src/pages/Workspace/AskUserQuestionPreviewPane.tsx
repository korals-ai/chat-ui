import { MessageSquareText } from "lucide-react";

import { t } from "@/i18n";

interface Props {
  label: string | null;
  preview: string | null;
  note: string;
  onNoteChange: (text: string) => void;
}

export function AskUserQuestionPreviewPane({
  label,
  preview,
  note,
  onNoteChange,
}: Props) {
  return (
    <div className="flex min-h-0 flex-col gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3">
      <div className="font-mono text-caption uppercase tracking-wider text-[var(--color-text-dim)]">
        {label ? t("chatAskPreviewOf", { label }) : t("chatAskPreview")}
      </div>
      <pre className="h-[22vh] min-h-[7rem] overflow-auto whitespace-pre-wrap rounded bg-[var(--color-background)] p-2.5 font-mono text-[12px] leading-relaxed text-[var(--color-text)]">
        {preview ?? (
          <span className="font-sans text-[var(--color-text-dim)]">
            {t("chatAskNoPreview")}
          </span>
        )}
      </pre>
      <label className="flex items-start gap-1.5 text-[12px] text-[var(--color-text-dim)]">
        <MessageSquareText size={13} className="mt-1.5 shrink-0" aria-hidden />
        <textarea
          rows={2}
          value={note}
          onChange={(e) => onNoteChange(e.target.value)}
          aria-label={t("chatAskNotesLabel")}
          placeholder={t("chatAskNotesPlaceholder")}
          className="w-full resize-y rounded-md border border-[var(--color-border)] bg-[var(--color-background)] px-2 py-1.5 text-[13px] text-[var(--color-text)] outline-none focus:border-[var(--color-accent)]"
        />
      </label>
    </div>
  );
}
