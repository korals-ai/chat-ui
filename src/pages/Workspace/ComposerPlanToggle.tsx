import { ListChecks } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { useCurrentChatActor } from "@/hooks/useChatActor";
import { t } from "@/i18n";
import { setPlanMode, usePlanMode } from "@/lib/planMode";
import { cn } from "@/lib/utils";

import { readNav } from "./navParams";

// The composer's Plan switch: while on, the next messages run in Claude
// Code's plan mode (the agent reads and plans, changes nothing). The member
// turns it off to run the plan.
export function ComposerPlanToggle() {
  const [searchParams] = useSearchParams();
  const chatId = readNav(searchParams).chatId;
  const on = usePlanMode(chatId);
  const { canAct } = useCurrentChatActor();
  if (chatId === null) return null;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={t("chatPlanModeLabel")}
      title={on ? t("chatPlanModeOnHint") : t("chatPlanModeOffHint")}
      disabled={!canAct}
      onClick={() => setPlanMode(chatId, !on)}
      className={cn(
        "flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm pointer-coarse:h-11",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]",
        "transition-colors duration-150 disabled:opacity-40",
        on
          ? "bg-[var(--color-accent)]/12 text-[var(--color-accent)]"
          : "text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]",
      )}
    >
      <ListChecks className="size-4" aria-hidden />
      {t("chatPlanMode")}
    </button>
  );
}

// Above the composer while Plan is on: what the switch does, and how to run
// the plan once the agent has written it.
export function ComposerPlanNotice() {
  const [searchParams] = useSearchParams();
  const on = usePlanMode(readNav(searchParams).chatId);
  if (!on) return null;
  return (
    <p
      role="status"
      data-testid="plan-mode-notice"
      className="mb-2 px-2 text-caption text-muted-foreground"
    >
      {t("chatPlanModeNotice")}
    </p>
  );
}
