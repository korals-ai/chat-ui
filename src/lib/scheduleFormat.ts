import cronstrue from "cronstrue";
import "cronstrue/locales/fa";

import { intlLocale, locale as uiLocale, t, type MessageKey } from "@/i18n";

import type { PauseReason, Schedule, ScheduleRun } from "@/lib/schedules";

interface ScheduleRule {
  cron: string | null;
  at: string | null;
  timezone: string;
}

const CRON_FIELD_COUNT = 5;

export function describeCron(cron: string): string | null {
  if (cron.trim().split(/\s+/).length !== CRON_FIELD_COUNT) return null;
  try {
    return cronstrue.toString(cron, {
      throwExceptionOnParseError: true,
      locale: uiLocale(),
    });
  } catch {
    return null;
  }
}

export function describeRule(
  rule: ScheduleRule,
  locale = intlLocale(),
): string {
  if (rule.at !== null)
    return t("shellScheduleRuleOnce", {
      when: formatInZone(rule.at, rule.timezone, locale, false),
    });
  if (rule.cron === null) return t("shellScheduleRuleNone");
  return (
    describeCron(rule.cron) ?? t("shellScheduleRuleCron", { cron: rule.cron })
  );
}

export function describeRuleWithZone(
  rule: ScheduleRule,
  locale = intlLocale(),
): string {
  return `${describeRule(rule, locale)} (${rule.timezone})`;
}

function formatInZone(
  iso: string,
  timeZone: string,
  locale: string | undefined,
  withZoneName: boolean,
): string {
  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...(withZoneName ? { timeZoneName: "short" } : {}),
  };
  const when = new Date(iso);
  try {
    return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(
      when,
    );
  } catch {
    return new Intl.DateTimeFormat(locale, {
      ...options,
      timeZone: "UTC",
      timeZoneName: "short",
    }).format(when);
  }
}

export function formatExactTime(
  iso: string,
  timeZone: string,
  locale = intlLocale(),
): string {
  return formatInZone(iso, timeZone, locale, true);
}

const RELATIVE_UNITS: { unit: Intl.RelativeTimeFormatUnit; ms: number }[] = [
  { unit: "year", ms: 365 * 24 * 60 * 60 * 1000 },
  { unit: "month", ms: 30 * 24 * 60 * 60 * 1000 },
  { unit: "day", ms: 24 * 60 * 60 * 1000 },
  { unit: "hour", ms: 60 * 60 * 1000 },
  { unit: "minute", ms: 60 * 1000 },
];

export function formatRelativeTime(
  iso: string,
  now: Date,
  locale = intlLocale(),
): string {
  const diff = new Date(iso).getTime() - now.getTime();
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const { unit, ms } of RELATIVE_UNITS) {
    if (Math.abs(diff) >= ms) return rtf.format(Math.round(diff / ms), unit);
  }
  return rtf.format(Math.round(diff / 1000), "second");
}

const PAUSE_REASON_LABELS: Record<PauseReason, MessageKey> = {
  member: "shellSchedulePausedByMember",
  failures: "shellSchedulePausedFailures",
  no_credit: "shellSchedulePausedNoCredit",
  owner_left: "shellSchedulePausedOwnerLeft",
  bad_rule: "shellSchedulePausedBadRule",
};

export function pauseReasonLabel(reason: PauseReason | null): string {
  return t(PAUSE_REASON_LABELS[reason ?? "member"]);
}

export function isAutoPause(reason: PauseReason | null): boolean {
  return reason !== null && reason !== "member";
}

const RUN_STATUS_LABELS: Record<ScheduleRun["status"], MessageKey> = {
  pending: "shellScheduleRunStatusPending",
  fired: "shellScheduleRunStatusFired",
  failed: "shellScheduleRunStatusFailed",
  skipped: "shellScheduleRunStatusSkipped",
};

export function runStatusLabel(status: ScheduleRun["status"]): string {
  return t(RUN_STATUS_LABELS[status]);
}

export function runTriggerLabel(trigger: ScheduleRun["trigger"]): string {
  return t(
    trigger === "manual"
      ? "shellScheduleTriggerManual"
      : "shellScheduleTriggerScheduled",
  );
}

export function runHasChat(run: ScheduleRun): boolean {
  return run.status === "fired";
}

export function editInChatRequest(schedule: Schedule): string {
  const rule = schedule.cron
    ? `cron \`${schedule.cron}\` (${describeRule(schedule)})`
    : `once at ${schedule.at}`;
  return [
    `I want to change my scheduled run "${schedule.name}" (schedule_id ${schedule.id}).`,
    `Current rule: ${rule}, timezone ${schedule.timezone}.`,
    "Current prompt:",
    '"""',
    schedule.prompt,
    '"""',
    `Propose the change with propose_schedule (schedule_id = ${schedule.id}).`,
    "The change I want: ",
  ].join("\n");
}
