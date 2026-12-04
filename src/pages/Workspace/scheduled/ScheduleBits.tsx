import { Lock, PauseCircle, ShieldAlert, Users } from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";
import { t } from "@/i18n";
import {
  formatExactTime,
  formatRelativeTime,
  isAutoPause,
  pauseReasonLabel,
  runHasChat,
} from "@/lib/scheduleFormat";
import type { PauseReason, ScheduleRun } from "@/lib/schedules";
import { cn } from "@/lib/utils";
import type { Visibility } from "@/types";

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  const Icon = visibility === "private" ? Lock : Users;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-caption",
        visibility === "private"
          ? "bg-amber-500/10 text-amber-600"
          : "bg-[var(--color-surface-2)] text-[var(--color-text-dim)]",
      )}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {visibility === "private" ? t("private") : t("team")}
    </span>
  );
}

export function PauseChip({ reason }: { reason: PauseReason | null }) {
  const auto = isAutoPause(reason);
  const Icon = auto ? ShieldAlert : PauseCircle;
  return (
    <span
      data-testid="schedule-pause-chip"
      data-auto-pause={auto ? "true" : "false"}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-caption font-medium",
        auto
          ? "border border-red-500/40 bg-red-500/10 text-red-600"
          : "bg-[var(--color-surface-2)] text-[var(--color-text-dim)]",
      )}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {pauseReasonLabel(reason)}
    </span>
  );
}

export function RelativeTime({
  iso,
  timeZone,
  now,
}: {
  iso: string;
  timeZone: string;
  now: Date;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="underline decoration-dotted underline-offset-2"
        >
          <time dateTime={iso}>{formatRelativeTime(iso, now)}</time>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {formatExactTime(iso, timeZone)}
      </TooltipContent>
    </Tooltip>
  );
}

const LAST_RUN_MARK: Record<
  Exclude<ScheduleRun["status"], "skipped">,
  string
> = {
  pending: "…",
  fired: "✓",
  failed: "✗",
};

const DETAIL_SEPARATOR = "·";

function lastRunMark(status: ScheduleRun["status"]): string {
  return status === "skipped"
    ? t("shellScheduleRunSkipped")
    : LAST_RUN_MARK[status];
}

export function LastRun({
  run,
  timeZone,
  now,
  onOpenChat,
}: {
  run: ScheduleRun;
  timeZone: string;
  now: Date;
  onOpenChat: (chatId: string) => void;
}) {
  const mark = (
    <span
      className={cn(
        run.status === "fired" && "text-[var(--color-success)]",
        run.status === "failed" && "text-red-600",
      )}
    >
      {lastRunMark(run.status)}
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1">
      {t("shellScheduleLastRun")}{" "}
      {runHasChat(run) ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenChat(run.chat_id);
          }}
          className="inline-flex items-center gap-1 rounded hover:underline"
          aria-label={t("shellScheduleOpenLastRunChat")}
        >
          {mark}
        </button>
      ) : (
        mark
      )}
      <RelativeTime iso={run.scheduled_for} timeZone={timeZone} now={now} />
      {run.reason && (
        <span className="text-[var(--color-text-dim)]">
          {DETAIL_SEPARATOR} {run.reason}
        </span>
      )}
    </span>
  );
}
