import type { Schedule } from "@/lib/schedules";
import type { Chat } from "@/types";

export interface ScheduleRunGroup {
  schedule: Schedule;
  newest: Chat;
  // Newest first.
  older: Chat[];
}

// A chat joins a schedule's group only when its owner is the schedule's
// owner: the chat's schedule_id is data the chat's creator supplied, the
// schedule's owner comes from identity.
export function groupScheduleRuns(
  chats: Chat[],
  schedules: Schedule[],
): { groups: ScheduleRunGroup[]; rest: Chat[] } {
  const byId = new Map(schedules.map((s) => [s.id, s]));
  const grouped = new Map<string, { schedule: Schedule; runs: Chat[] }>();
  const rest: Chat[] = [];
  for (const chat of chats) {
    const schedule = chat.schedule_id ? byId.get(chat.schedule_id) : undefined;
    if (!schedule || chat.owner_user_id !== schedule.owner_user_id) {
      rest.push(chat);
      continue;
    }
    const group = grouped.get(schedule.id);
    if (group) group.runs.push(chat);
    else grouped.set(schedule.id, { schedule, runs: [chat] });
  }
  const groups: ScheduleRunGroup[] = [];
  for (const { schedule, runs } of grouped.values()) {
    const [newest, ...older] = runs.sort((a, b) => b.created_at - a.created_at);
    if (newest) groups.push({ schedule, newest, older });
  }
  return { groups, rest };
}
