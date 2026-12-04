import type { Schedule } from "@/lib/schedules";
import type { Visibility } from "@/types";

export const PROPOSE_SCHEDULE_TOOL = "mcp__schedules__propose_schedule";

export interface ScheduleProposal {
  name: string;
  prompt: string;
  cron: string | null;
  at: string | null;
  timezone: string | null;
  visibility: Visibility | null;
  scheduleId: string | null;
}

function optionalString(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

export function proposalFromArgs(args: unknown): ScheduleProposal | null {
  if (typeof args !== "object" || args === null) return null;
  const raw = args as Record<string, unknown>;
  const name = optionalString(raw.name);
  const prompt = optionalString(raw.prompt);
  const cron = optionalString(raw.cron);
  const at = optionalString(raw.at);
  if (name === null || prompt === null) return null;
  if ((cron === null) === (at === null)) return null;
  const visibility =
    raw.visibility === "team" || raw.visibility === "private"
      ? raw.visibility
      : null;
  return {
    name,
    prompt,
    cron,
    at,
    timezone: optionalString(raw.timezone),
    visibility,
    scheduleId: optionalString(raw.schedule_id),
  };
}

type LoosePart = { type?: unknown; toolName?: unknown; isError?: unknown };

export function isProposeScheduleCardPart(raw: unknown): boolean {
  if (typeof raw !== "object" || raw === null) return false;
  const part = raw as LoosePart;
  return (
    part.type === "tool-call" &&
    part.toolName === PROPOSE_SCHEDULE_TOOL &&
    part.isError !== true
  );
}

export function browserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function supportedTimezones(): string[] {
  return Intl.supportedValuesOf("timeZone");
}

export function initialTimezone(
  proposed: string | null,
  browser: string,
  supported: readonly string[],
): string {
  return proposed !== null && supported.includes(proposed) ? proposed : browser;
}

export function timezoneChoices(
  supported: readonly string[],
  selected: string,
): string[] {
  return supported.includes(selected)
    ? [...supported]
    : [selected, ...supported];
}

export function scheduleMatchesProposal(
  schedule: Schedule,
  proposal: ScheduleProposal,
): boolean {
  return (
    schedule.name === proposal.name &&
    schedule.prompt === proposal.prompt &&
    schedule.cron === proposal.cron &&
    sameInstant(schedule.at, proposal.at) &&
    (proposal.timezone === null || schedule.timezone === proposal.timezone)
  );
}

function sameInstant(a: string | null, b: string | null): boolean {
  if (a === null || b === null) return a === b;
  return new Date(a).getTime() === new Date(b).getTime();
}
