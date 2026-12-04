import { Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

export const SIDEBAR_ROW_CLASS =
  "relative flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-[var(--color-text)] transition-colors duration-150 hover:bg-[var(--color-soft)] pointer-coarse:min-h-[44px]";

export const SIDEBAR_ROW_ACTIVE_CLASS = "bg-[var(--color-soft)] font-medium";

export const SIDEBAR_ROW_ICON_CLASS =
  "h-4 w-4 shrink-0 text-[var(--color-text-dim)]";

export const SIDEBAR_LABEL_CLASS =
  "px-2.5 pt-4 pb-1 text-[12px] font-medium text-[var(--color-text-dim)]";

// The New chat and Search chats entries above a chat list: the sidebar's
// and the desktop Assistant window's.
export function NewChatButton({
  onClick,
  testId,
}: {
  onClick: () => void;
  testId: string;
}) {
  // A calm outline button (shadcn Button `outline`, as Vercel's chatbot and
  // Dify's secondary New chat): the brand colour is kept for Send.
  return (
    <Button
      type="button"
      variant="outline"
      data-testid={testId}
      onClick={onClick}
      className="ui-press h-[38px] w-full rounded-control bg-[var(--color-background)] text-[13px] text-[var(--color-text)] pointer-coarse:h-[44px]"
    >
      <Plus className="h-4 w-4 text-[var(--color-text-dim)]" aria-hidden />
      {t("newChat")}
    </Button>
  );
}

export function SearchChatsButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={SIDEBAR_ROW_CLASS}>
      <Search className={SIDEBAR_ROW_ICON_CLASS} aria-hidden />
      <span className="flex-1 text-start text-[var(--color-text-dim)]">
        {t("searchChats")}
      </span>
    </button>
  );
}
