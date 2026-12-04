const KEY = "korals.scheduleRunsSeen";

type Seen = Record<string, string>;

function read(): Seen {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as Seen) : {};
  } catch {
    return {};
  }
}

// The newest run chat the member has seen, per schedule. A schedule seen for
// the first time is recorded as seen, so existing runs never show as new.
export function hasUnseenRun(scheduleId: string, newestRunId: string): boolean {
  const seen = read();
  if (!(scheduleId in seen)) {
    markRunSeen(scheduleId, newestRunId);
    return false;
  }
  return seen[scheduleId] !== newestRunId;
}

export function markRunSeen(scheduleId: string, newestRunId: string): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...read(), [scheduleId]: newestRunId }),
    );
  } catch {
    // storage unavailable: the marker just stays off
  }
}
