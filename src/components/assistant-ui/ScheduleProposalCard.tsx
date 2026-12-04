import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { useMemo, useState, type FC } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, CheckCircle2 } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { useCurrentChatActor } from "@/hooks/useChatActor";
import { chatQuery } from "@/lib/chatAccess";
import { detectDir } from "@/lib/detectDir";
import {
  browserTimezone,
  initialTimezone,
  proposalFromArgs,
  scheduleMatchesProposal,
  supportedTimezones,
  timezoneChoices,
  type ScheduleProposal,
} from "@/lib/proposeSchedule";
import { describeRuleWithZone, formatExactTime } from "@/lib/scheduleFormat";
import {
  useCreateSchedule,
  useSchedules,
  useUpdateSchedule,
  type Schedule,
} from "@/lib/schedules";
import { t } from "@/i18n";
import { readNav, writeNav } from "@/pages/Workspace/navParams";
import type { Visibility } from "@/types";

const SEPARATOR = "·";

export const ScheduleProposalCard: FC<{
  toolCallId: string;
  args: unknown;
}> = ({ toolCallId, args }) => {
  const proposal = useMemo(() => proposalFromArgs(args), [args]);
  if (proposal === null) return null;
  return <ProposalCard toolCallId={toolCallId} proposal={proposal} />;
};

function ProposalCard({
  toolCallId,
  proposal,
}: {
  toolCallId: string;
  proposal: ScheduleProposal;
}) {
  const actor = useCurrentChatActor();
  const [searchParams, setSearchParams] = useSearchParams();
  const chatId = readNav(searchParams).chatId;
  const { data: chat } = useQuery({
    ...chatQuery(chatId ?? ""),
    enabled: chatId !== null,
  });
  const schedules = useSchedules();
  const create = useCreateSchedule();
  const update = useUpdateSchedule();
  const isUpdate = proposal.scheduleId !== null;

  const zones = useMemo(() => supportedTimezones(), []);
  const [pickedTimezone, setTimezone] = useState<string | null>(null);
  const [pickedVisibility, setVisibility] = useState<Visibility | null>(
    proposal.visibility,
  );
  const visibility: Visibility = pickedVisibility ?? chat?.visibility ?? "team";
  const [dismissed, setDismissed] = useState(false);

  const listed = schedules.data?.schedules;
  const target = isUpdate
    ? listed?.find((s) => s.id === proposal.scheduleId)
    : undefined;
  const timezone =
    pickedTimezone ??
    initialTimezone(
      proposal.timezone ?? target?.timezone ?? null,
      browserTimezone(),
      zones,
    );
  const done: Schedule | undefined = isUpdate
    ? (update.data ??
      (target && scheduleMatchesProposal(target, proposal)
        ? target
        : undefined))
    : (listed?.find((s) => s.client_request_id === toolCallId) ?? create.data);

  const openSchedule = (scheduleId: string) =>
    setSearchParams(
      writeNav(searchParams, {
        view: "scheduled",
        scheduleId,
        chatId: null,
      }),
    );

  if (done) {
    const runAt =
      done.next_run_at === null
        ? t("chatScheduleNoUpcomingRun")
        : t(isUpdate ? "chatScheduleNextRun" : "chatScheduleFirstRun", {
            time: formatExactTime(done.next_run_at, done.timezone),
          });
    return (
      <div
        role="group"
        aria-label={
          isUpdate
            ? t("chatScheduleUpdatedLabel")
            : t("chatScheduleCreatedLabel")
        }
        className="my-2 flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-[13px]"
      >
        <CheckCircle2
          className="h-4 w-4 text-[var(--color-success)]"
          aria-hidden
        />
        <span className="font-medium">
          {isUpdate
            ? t("chatScheduleUpdatedCheck")
            : t("chatScheduleScheduledCheck")}
        </span>
        <span dir={detectDir(done.name)} className="truncate">
          {done.name}
        </span>
        <span className="text-[var(--color-text-dim)]">
          {SEPARATOR} {runAt}
        </span>
        <span className="text-[var(--color-text-dim)]">{SEPARATOR}</span>
        <button
          type="button"
          className="text-[var(--color-accent)] hover:underline"
          onClick={() => openSchedule(done.id)}
        >
          {t("chatScheduleView")}
        </button>
      </div>
    );
  }

  if (dismissed) {
    return (
      <div className="my-2 flex items-center gap-2 text-sm text-[var(--color-text-dim)]">
        <CalendarClock className="h-3.5 w-3.5" aria-hidden />
        <span>
          {t(isUpdate ? "chatScheduleNotUpdated" : "chatScheduleNotScheduled", {
            name: proposal.name,
          })}
        </span>
        <button
          type="button"
          className="text-[var(--color-accent)] hover:underline"
          onClick={() => setDismissed(false)}
        >
          {t("chatScheduleReviewAgain")}
        </button>
      </div>
    );
  }

  const mutation = isUpdate ? update : create;
  const error = mutation.error;
  const ownsTarget = !isUpdate || target === undefined || target.mine;
  const canAct = actor.canAct && ownsTarget;
  const rule = { cron: proposal.cron, at: proposal.at, timezone };

  const submit = () => {
    const shared = {
      name: proposal.name,
      prompt: proposal.prompt,
      timezone,
      ...(proposal.cron !== null ? { cron: proposal.cron } : {}),
      ...(proposal.at !== null ? { at: proposal.at } : {}),
    };
    if (proposal.scheduleId !== null) {
      update.mutate({ scheduleId: proposal.scheduleId, body: shared });
    } else {
      create.mutate({ ...shared, client_request_id: toolCallId, visibility });
    }
  };

  return (
    <div
      role="group"
      aria-label={
        isUpdate
          ? t("chatScheduleProposedChangeLabel")
          : t("chatScheduleProposedLabel")
      }
      className="my-2 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm"
    >
      <div className="flex flex-col gap-2.5 px-4 py-3">
        <div className="flex items-center gap-1.5 font-mono text-caption uppercase tracking-wider text-[var(--color-text-dim)]">
          <CalendarClock size={12} aria-hidden />
          {isUpdate
            ? t("chatScheduleChangeHeading")
            : t("chatScheduleNewHeading")}
        </div>
        <div
          dir={detectDir(proposal.name)}
          className="wrap-break-word text-[15px] font-medium"
        >
          {proposal.name}
        </div>
        <div>
          <div className="text-[14px] font-medium" data-testid="proposal-rule">
            {describeRuleWithZone(rule)}
          </div>
          {proposal.cron !== null && (
            <div className="font-mono text-caption text-[var(--color-text-dim)]">
              {proposal.cron}
            </div>
          )}
          {target && (
            <div className="text-[12px] text-[var(--color-text-dim)]">
              {t("chatScheduleCurrently", {
                rule: describeRuleWithZone(target),
              })}
            </div>
          )}
        </div>
        <div>
          <div className="mb-1 text-[12px] text-[var(--color-text-dim)]">
            {t("chatScheduleRunSendsAsYou")}
          </div>
          <pre
            dir={detectDir(proposal.prompt)}
            data-testid="proposal-prompt"
            className="max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-md border border-[var(--color-border)] bg-[var(--color-background)] p-2.5 font-sans text-[13px]"
          >
            {proposal.prompt}
          </pre>
        </div>
        {canAct ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-[12px] text-[var(--color-text-dim)]">
              {t("chatScheduleTimezone")}
              <Select
                aria-label={t("chatScheduleTimezone")}
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                disabled={mutation.isPending}
              >
                {timezoneChoices(zones, timezone).map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </Select>
            </label>
            {!isUpdate && (
              <label className="flex flex-col gap-1 text-[12px] text-[var(--color-text-dim)]">
                {t("chatScheduleWhoCanSee")}
                <Select
                  aria-label={t("chatScheduleWhoCanSee")}
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as Visibility)}
                  disabled={mutation.isPending}
                >
                  <option value="team">{t("visibleToTeam")}</option>
                  <option value="private">{t("privateToMe")}</option>
                </Select>
                <span>{t("chatScheduleVisibilityHint")}</span>
              </label>
            )}
          </div>
        ) : (
          <p className="text-[12px] text-amber-600">
            {actor.canAct
              ? t("chatScheduleOwnerOnlyChange")
              : t("chatScheduleChatOwnerOnlyConfirm")}
          </p>
        )}
        {error && (
          <div role="alert" className="text-sm">
            <p className="text-red-600">{error.detail ?? error.message}</p>
            <p className="text-[var(--color-text-dim)]">
              {t("chatScheduleAskAgentFix")}
            </p>
          </div>
        )}
      </div>
      {canAct && (
        <div className="flex justify-end gap-2 border-t border-[var(--color-border)] px-4 py-2.5">
          <Button
            variant="outline"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => setDismissed(true)}
          >
            {t("chatScheduleCancel")}
          </Button>
          <Button
            size="sm"
            disabled={mutation.isPending || schedules.isPending}
            onClick={submit}
          >
            {isUpdate ? t("chatScheduleUpdate") : t("chatScheduleSubmit")}
          </Button>
        </div>
      )}
    </div>
  );
}

export const ScheduleProposalToolUI: ToolCallMessagePartComponent = (part) =>
  part.isError === true ? null : (
    <ScheduleProposalCard toolCallId={part.toolCallId} args={part.args} />
  );
