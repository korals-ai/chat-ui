// Copied from assistant-ui/assistant-ui packages/ui/src/components/react/assistant-ui/elements/connection-state.tsx at @assistant-ui/react@0.15.32
// ConnectionState
// Changed: strings go through t(); the "dropped" phase shows a hint line and the retry label is t("retry").
// Changed: the one surface it imported (paper) is inlined; mono is unused and not imported.
// Changed: attempt and resumedTokens props removed (nothing here counts either); a `detail` line shows under "reconnecting".
// Changed: role="status", aria-hidden icons, the success token colour, and duration/easing tokens instead of 300ms/150ms.
import type { ComponentProps } from "react";
import { CheckIcon, CloudOffIcon, Loader2Icon } from "lucide-react";

import { t } from "@/i18n";
import { cn } from "@/lib/utils";

const paper = "bg-background border border-border/60 dark:bg-popover";

export type ConnectionPhase = "online" | "dropped" | "reconnecting" | "resumed";

export function ConnectionState({
  phase,
  detail,
  onRetry,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children" | "phase" | "onRetry"> & {
  phase: ConnectionPhase;
  detail?: string | null;
  onRetry?: () => void;
}) {
  if (phase === "online") return null;

  return (
    <div
      data-slot="connection-state"
      role="status"
      className={cn(
        paper,
        "fade-in slide-in-from-top-1 animate-in flex w-full max-w-sm items-center gap-2.5 rounded-2xl px-3.5 py-2.5 duration-(--duration-sheet) ease-out-soft",
        className,
      )}
      {...props}
    >
      {phase === "dropped" && (
        <>
          <CloudOffIcon
            aria-hidden="true"
            className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
          />
          <span className="flex min-w-0 flex-1 flex-col text-[13px]">
            {t("workspaceRestartStalled")}
            <span className="text-caption text-muted-foreground">
              {t("workspaceRestartStalledHint")}
            </span>
          </span>
          <button
            type="button"
            onClick={onRetry}
            className="text-foreground/70 hover:bg-foreground/[0.06] hover:text-foreground/95 shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition-[background-color,color,scale] duration-(--duration-press) ease-out-soft active:scale-[0.96]"
          >
            {t("retry")}
          </button>
        </>
      )}

      {phase === "reconnecting" && (
        <>
          <Loader2Icon
            aria-hidden="true"
            className="text-muted-foreground size-3.5 shrink-0 animate-spin motion-reduce:animate-none"
          />
          <span className="flex min-w-0 flex-1 flex-col text-[13px]">
            {t("connReconnecting")}
            {detail && (
              <span className="text-caption text-amber-600 dark:text-amber-400">
                {detail}
              </span>
            )}
          </span>
        </>
      )}

      {phase === "resumed" && (
        <>
          <CheckIcon
            aria-hidden="true"
            className="size-3.5 shrink-0 text-[var(--color-success)]"
          />
          <span className="min-w-0 flex-1 text-[13px]">
            {t("connReconnected")}
          </span>
        </>
      )}
    </div>
  );
}
