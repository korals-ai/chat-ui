import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { t, type MessageKey } from "@/i18n";
import { detectDir } from "@/lib/detectDir";
import {
  describeRuleWithZone,
  formatExactTime,
  runHasChat,
  runStatusLabel,
  runTriggerLabel,
} from "@/lib/scheduleFormat";
import { useScheduleRuns, type Schedule } from "@/lib/schedules";
import { useNow } from "@/lib/useNow";

import { ScheduleActions } from "./ScheduleActions";
import { PauseChip, RelativeTime, VisibilityBadge } from "./ScheduleBits";

const VISIBILITY_DETAIL: Record<Schedule["visibility"], MessageKey> = {
  team: "shellScheduleVisibilityTeam",
  private: "shellScheduleVisibilityPrivate",
};

export function ScheduleDetail({
  schedule,
  ownerName,
  onBack,
  onOpenChat,
  onEditInChat,
}: {
  schedule: Schedule;
  ownerName: string;
  onBack: () => void;
  onOpenChat: (chatId: string) => void;
  onEditInChat: (schedule: Schedule) => void;
}) {
  const now = useNow(60_000);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-4">
      <Button variant="ghost" size="sm" className="self-start" onClick={onBack}>
        <ArrowLeft className="h-4 w-4" />
        {t("shellAllSchedules")}
      </Button>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1
            dir={detectDir(schedule.name)}
            className="wrap-break-word text-xl font-bold text-[var(--color-text)]"
          >
            {schedule.name}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <VisibilityBadge visibility={schedule.visibility} />
            {schedule.paused && <PauseChip reason={schedule.pause_reason} />}
          </div>
        </div>
        {schedule.mine && (
          <ScheduleActions
            schedule={schedule}
            onEditInChat={onEditInChat}
            onDeleted={onBack}
          />
        )}
      </div>

      <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2 text-[13px]">
        <Field label={t("shellScheduleRule")}>
          <div>{describeRuleWithZone(schedule)}</div>
          {schedule.cron && (
            <div className="font-mono text-caption text-[var(--color-text-dim)]">
              {schedule.cron}
            </div>
          )}
        </Field>
        <Field label={t("shellScheduleVisibility")}>
          {t(VISIBILITY_DETAIL[schedule.visibility])}
        </Field>
        <Field label={t("shellOwner")}>{ownerName}</Field>
        <Field label={t("shellNextRun")}>
          {schedule.paused || schedule.next_run_at === null ? (
            t("shellScheduleNone")
          ) : (
            <>
              <RelativeTime
                iso={schedule.next_run_at}
                timeZone={schedule.timezone}
                now={now}
              />{" "}
              <span className="text-[var(--color-text-dim)]">
                ({formatExactTime(schedule.next_run_at, schedule.timezone)})
              </span>
            </>
          )}
        </Field>
        <Field label={t("shellScheduleCreated")}>
          {formatExactTime(schedule.created_at, schedule.timezone)}
        </Field>
      </dl>

      <section>
        <h2 className="mb-1.5 text-[13px] font-medium">
          {t("shellSchedulePrompt")}
        </h2>
        <pre
          dir={detectDir(schedule.prompt)}
          data-testid="schedule-prompt"
          className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3 font-sans text-[13px]"
        >
          {schedule.prompt}
        </pre>
      </section>

      <section>
        <h2 className="mb-1.5 text-[13px] font-medium">
          {t("shellScheduleRunHistory")}
        </h2>
        <RunHistory
          scheduleId={schedule.id}
          timeZone={schedule.timezone}
          onOpenChat={onOpenChat}
        />
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-[var(--color-text-dim)]">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}

function RunHistory({
  scheduleId,
  timeZone,
  onOpenChat,
}: {
  scheduleId: string;
  timeZone: string;
  onOpenChat: (chatId: string) => void;
}) {
  const runs = useScheduleRuns(scheduleId);
  if (runs.isPending)
    return (
      <p className="text-[13px] text-[var(--color-text-dim)]">
        {t("shellScheduleLoadingRuns")}
      </p>
    );
  if (runs.isError)
    return (
      <div role="alert" className="flex items-center gap-2 text-[13px]">
        <span className="text-red-600">{t("shellScheduleRunsFailed")}</span>
        <Button variant="outline" size="sm" onClick={() => runs.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  if (runs.data.length === 0)
    return (
      <p className="text-[13px] text-[var(--color-text-dim)]">
        {t("shellScheduleNoRuns")}
      </p>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-start text-sm">
        <thead className="text-[var(--color-text-dim)]">
          <tr>
            <th className="py-1 pe-3 font-medium">
              {t("shellScheduleColScheduledFor")}
            </th>
            <th className="py-1 pe-3 font-medium">
              {t("shellScheduleColTrigger")}
            </th>
            <th className="py-1 pe-3 font-medium">
              {t("shellScheduleColStatus")}
            </th>
            <th className="py-1 pe-3 font-medium">
              {t("shellScheduleColReason")}
            </th>
            <th className="py-1 pe-3 font-medium">
              {t("shellScheduleColAttempts")}
            </th>
            <th className="py-1 font-medium">
              <span className="sr-only">{t("chat")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {runs.data.map((run) => (
            <tr
              key={`${run.scheduled_for}-${run.chat_id}`}
              className="border-t border-[var(--color-border)]"
            >
              <td className="py-1.5 pe-3">
                {formatExactTime(run.scheduled_for, timeZone)}
              </td>
              <td className="py-1.5 pe-3">{runTriggerLabel(run.trigger)}</td>
              <td className="py-1.5 pe-3">{runStatusLabel(run.status)}</td>
              <td className="py-1.5 pe-3">{run.reason ?? ""}</td>
              <td className="py-1.5 pe-3">{run.attempts}</td>
              <td className="py-1.5">
                {runHasChat(run) && (
                  <button
                    type="button"
                    className="text-[var(--color-accent)] hover:underline"
                    onClick={() => onOpenChat(run.chat_id)}
                  >
                    {t("shellScheduleOpenChat")}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
