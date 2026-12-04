import { Logs } from "lucide-react";

import { useWatchedChatSession } from "@/hooks/useWatchedChatSession";
import { t } from "@/i18n";

/**
 * The chat header's way into the log: one quiet icon, named only on hover.
 * It hides once the log is open.
 */
export function LogHeaderButton({
  chatId,
  panelShown,
  onOpen,
}: {
  chatId: string;
  panelShown: boolean;
  onOpen: () => void;
}) {
  const session = useWatchedChatSession(chatId);
  if (panelShown || session === null) return null;
  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid="log-open"
      title={t("logOpen")}
      aria-label={t("logOpen")}
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--color-text-dim)] opacity-60 hover:bg-[var(--color-surface-2)] hover:opacity-100 [&_svg]:size-3.5"
    >
      <Logs />
    </button>
  );
}
