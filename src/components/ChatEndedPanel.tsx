import { DatabaseZap, FolderX, RefreshCw } from "lucide-react";

import { t } from "@/i18n";
import type { ChatEndCause } from "@/lib/chatSessionPool";

const COPY = {
  tenant_gone: {
    Icon: FolderX,
    title: "chatEndedTenantGoneTitle",
    body: "chatEndedTenantGoneBody",
  },
  storage_lost: {
    Icon: DatabaseZap,
    title: "chatEndedStorageLostTitle",
    body: "chatEndedStorageLostBody",
  },
  update_required: {
    Icon: RefreshCw,
    title: "shellUpdateRequiredTitle",
    body: "shellUpdateRequiredBody",
  },
} as const;

export default function ChatEndedPanel({
  cause,
  onBack,
}: {
  cause: ChatEndCause;
  onBack: () => void;
}) {
  const { Icon, title, body } = COPY[cause];
  return (
    <div
      className="flex flex-col items-center gap-3.5 px-6 text-center"
      data-testid={`chat-ended-panel-${cause}`}
    >
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[var(--color-surface-2)] text-[var(--color-text-muted)]">
        <Icon className="h-7 w-7" />
      </div>
      <p className="text-[17px] font-medium text-[var(--color-text)]">
        {t(title)}
      </p>
      <p className="max-w-[32ch] text-[13px] text-[var(--color-text-dim)]">
        {t(body)}
      </p>
      <button
        type="button"
        onClick={onBack}
        className="mt-1 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-text)] hover:bg-[var(--color-surface)]"
      >
        {t("backToChats")}
      </button>
    </div>
  );
}
