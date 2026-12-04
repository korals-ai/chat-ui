import { Trash2 } from "lucide-react";

import { t } from "@/i18n";

export default function ChatDeletedPanel({
  onBack,
}: {
  onBack?: (() => void) | undefined;
}) {
  return (
    <div
      className="flex flex-col items-center gap-3.5 px-6 text-center"
      data-testid="chat-deleted-panel"
    >
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[var(--color-surface-2)] text-[var(--color-text-muted)]">
        <Trash2 className="h-7 w-7" />
      </div>
      <p className="text-[17px] font-medium text-[var(--color-text)]">
        {t("shellChatDeletedTitle")}
      </p>
      <p className="max-w-[32ch] text-[13px] text-[var(--color-text-dim)]">
        {t("shellChatDeletedBody")}
      </p>
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="mt-1 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-text)] hover:bg-[var(--color-surface)]"
        >
          {t("backToChats")}
        </button>
      )}
    </div>
  );
}
