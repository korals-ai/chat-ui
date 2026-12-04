import { useQuery } from "@tanstack/react-query";
import { CalendarClock } from "lucide-react";
import { useAuth } from "react-oidc-context";

import { useApiClient } from "@/auth/apiClient";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import { detectDir } from "@/lib/detectDir";
import { describeRuleWithZone } from "@/lib/scheduleFormat";
import { useSchedules, type Schedule } from "@/lib/schedules";
import { resolveSharers } from "@/lib/sharePrompt";
import { useNow } from "@/lib/useNow";
import type { CompanyMember } from "@/types";

import { ScheduleActions } from "./ScheduleActions";
import { ScheduleDetail } from "./ScheduleDetail";
import {
  LastRun,
  PauseChip,
  RelativeTime,
  VisibilityBadge,
} from "./ScheduleBits";

const MEMBERS_KEY = ["company-members"];

function useOwnerName(): (schedule: Schedule) => string {
  const auth = useAuth();
  const api = useApiClient();
  const { data: members = [] } = useQuery({
    queryKey: MEMBERS_KEY,
    queryFn: () => api.get<CompanyMember[]>("/api/tenants/members"),
    enabled: auth.isAuthenticated,
  });
  return (schedule) => {
    if (schedule.mine) return t("you");
    return (
      resolveSharers([schedule.owner_user_id], members)[0]?.name ??
      t("shellScheduleTeammate")
    );
  };
}

export function ScheduledPage({
  scheduleId,
  onOpenSchedule,
  onOpenChat,
  onEditInChat,
}: {
  scheduleId: string | null;
  onOpenSchedule: (scheduleId: string | null) => void;
  onOpenChat: (chatId: string) => void;
  onEditInChat: (schedule: Schedule) => void;
}) {
  const schedules = useSchedules();
  const ownerName = useOwnerName();

  let body;
  if (schedules.isPending) {
    body = (
      <p className="px-4 py-6 text-[13px] text-[var(--color-text-dim)]">
        {t("shellScheduleLoading")}
      </p>
    );
  } else if (schedules.isError) {
    body = (
      <div role="alert" className="flex flex-col items-start gap-2 px-4 py-6">
        <p className="text-[13px] text-red-600">
          {t("shellScheduleLoadFailed")}
        </p>
        <Button variant="outline" size="sm" onClick={() => schedules.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  } else if (scheduleId !== null) {
    const schedule = schedules.data.schedules.find((s) => s.id === scheduleId);
    return (
      <div className="h-full overflow-y-auto" data-testid="scheduled-page">
        {schedule ? (
          <ScheduleDetail
            schedule={schedule}
            ownerName={ownerName(schedule)}
            onBack={() => onOpenSchedule(null)}
            onOpenChat={onOpenChat}
            onEditInChat={onEditInChat}
          />
        ) : (
          <div className="mx-auto flex max-w-3xl flex-col items-start gap-2 px-4 py-6 text-[13px]">
            <p>{t("shellScheduleNotFound")}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenSchedule(null)}
            >
              {t("shellAllSchedules")}
            </Button>
          </div>
        )}
      </div>
    );
  } else if (schedules.data.schedules.length === 0) {
    body = (
      <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
        <CalendarClock
          className="h-8 w-8 text-[var(--color-text-dim)]"
          aria-hidden
        />
        <p className="text-[14px] font-medium">
          {t("shellScheduleEmptyTitle")}
        </p>
        <p className="max-w-sm text-[13px] text-[var(--color-text-dim)]">
          {t("shellScheduleEmptyHint")}
        </p>
      </div>
    );
  } else {
    body = (
      <ul className="flex flex-col" aria-label={t("shellSchedulesList")}>
        {schedules.data.schedules.map((s) => (
          <ScheduleRow
            key={s.id}
            schedule={s}
            ownerName={ownerName(s)}
            onOpen={() => onOpenSchedule(s.id)}
            onOpenChat={onOpenChat}
            onEditInChat={onEditInChat}
          />
        ))}
      </ul>
    );
  }

  return (
    <div className="h-full overflow-y-auto" data-testid="scheduled-page">
      <div className="mx-auto flex w-full max-w-3xl flex-col py-4">
        <h1 className="px-4 pb-2 text-xl font-bold text-[var(--color-text)]">
          {t("scheduled")}
        </h1>
        {body}
        {schedules.isSuccess && (
          <p className="px-4 pt-3 text-[12px] text-[var(--color-text-dim)]">
            {t("shellSchedulesUsed", {
              used: schedules.data.used,
              max: schedules.data.max,
            })}
          </p>
        )}
      </div>
    </div>
  );
}

function ScheduleRow({
  schedule,
  ownerName,
  onOpen,
  onOpenChat,
  onEditInChat,
}: {
  schedule: Schedule;
  ownerName: string;
  onOpen: () => void;
  onOpenChat: (chatId: string) => void;
  onEditInChat: (schedule: Schedule) => void;
}) {
  const now = useNow(60_000);
  return (
    <li
      data-testid="schedule-row"
      className="flex items-start gap-3 border-b border-[var(--color-border)] px-4 py-3 hover:bg-[var(--color-surface)]"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            dir={detectDir(schedule.name)}
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
            className="truncate text-start text-[14px] font-medium text-[var(--color-text)] hover:underline"
          >
            {schedule.name}
          </button>
          <VisibilityBadge visibility={schedule.visibility} />
          {schedule.paused && <PauseChip reason={schedule.pause_reason} />}
        </div>
        <p className="mt-0.5 text-sm text-[var(--color-text)]">
          {describeRuleWithZone(schedule)}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-[var(--color-text-dim)]">
          {!schedule.paused && schedule.next_run_at !== null && (
            <span>
              {t("shellNextRun")}{" "}
              <RelativeTime
                iso={schedule.next_run_at}
                timeZone={schedule.timezone}
                now={now}
              />
            </span>
          )}
          {schedule.last_run && (
            <LastRun
              run={schedule.last_run}
              timeZone={schedule.timezone}
              now={now}
              onOpenChat={onOpenChat}
            />
          )}
          {!schedule.mine && (
            <span>{t("shellScheduleBy", { name: ownerName })}</span>
          )}
        </p>
      </div>
      {schedule.mine && (
        <ScheduleActions schedule={schedule} onEditInChat={onEditInChat} />
      )}
    </li>
  );
}
