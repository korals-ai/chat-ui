import { t } from "@/i18n";
import { cn } from "@/lib/utils";

// The chat header's offer to reopen a closed browser view while the agent
// browses (a pulsing dot) or waits on the person ("needs you").
export function BrowserReopenPill({
  needsYou,
  onOpen,
}: {
  needsYou: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid="cobrowse-reopen"
      data-state={needsYou ? "needs-you" : "browsing"}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-caption hover:bg-[var(--color-surface-2)]",
        needsYou
          ? "border-[var(--color-attention)] bg-[var(--color-attention-soft)] font-medium text-[var(--color-attention)]"
          : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          needsYou
            ? "bg-[var(--color-attention)]"
            : "animate-pulse bg-[var(--color-success)] motion-reduce:animate-none",
        )}
      />
      {needsYou ? t("needsYou") : t("agentIsBrowsing")}
    </button>
  );
}
