import type { TimelineItem } from "@/lib/chatSessionPool";

// "Schedule this chat": the schedule a chat pre-fills. Each run starts a new
// chat with only its prompt, so the prompt is the chat's own task (its first
// message), not "run that again".

export type Repeat = "daily" | "weekdays" | "weekly" | "once";

export interface ChatScheduleForm {
  repeat: Repeat;
  /** "HH:MM", in the browser's timezone. */
  time: string;
  /** 0 (Sunday) to 6, for "weekly". */
  weekday: number;
  /** "YYYY-MM-DD", for "once". */
  date: string;
}

/** The chat's task: the text of its first message; "" before it has one,
 * and while older messages are not loaded (the first one loaded is then not
 * the chat's first), so the member writes the task. */
export function chatTask(
  timeline: readonly TimelineItem[],
  historyComplete: boolean,
): string {
  if (!historyComplete) return "";
  const first = timeline.find((item) => item.kind === "user");
  return first?.kind === "user" ? first.text.trim() : "";
}

/** Whether the chat has a message to schedule from. */
export function chatHasMessage(timeline: readonly TimelineItem[]): boolean {
  return timeline.some((item) => item.kind === "user");
}

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The schedule rule the form names: a cron in the form's timezone, or one
 * instant (RFC 3339) for "once"; null while the form is incomplete. */
export function ruleFromForm(
  form: ChatScheduleForm,
): { cron: string } | { at: string } | null {
  const time = TIME.exec(form.time);
  if (!time) return null;
  const minute = Number(time[2]);
  const hour = Number(time[1]);
  switch (form.repeat) {
    case "daily":
      return { cron: `${minute} ${hour} * * *` };
    case "weekdays":
      return { cron: `${minute} ${hour} * * 1-5` };
    case "weekly":
      return { cron: `${minute} ${hour} * * ${form.weekday}` };
    case "once": {
      if (!DATE.test(form.date)) return null;
      const at = new Date(`${form.date}T${form.time}:00`);
      return Number.isNaN(at.getTime()) ? null : { at: at.toISOString() };
    }
  }
}
