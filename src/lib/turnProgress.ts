import { intlLocale, t, type MessageKey } from "@/i18n";
import type { TurnStep } from "@/lib/turnActivityFromParts";

type ToolStep = Extract<TurnStep, { kind: "tool" }>;

const TODO_TOOL = "TodoWrite";

type TodoStatus = "pending" | "in_progress" | "completed";

export interface TodoItem {
  content: string;
  activeForm: string;
  status: TodoStatus;
}

// Claude Code folds steps of one kind into one line ("Read 3 files, ran 2
// commands"); these are the kinds it folds.
type StepFamily = "read" | "search" | "command" | "edit" | "web";

const FAMILY_OF_TOOL: Record<string, StepFamily> = {
  Read: "read",
  Grep: "search",
  Glob: "search",
  Bash: "command",
  BashOutput: "command",
  Edit: "edit",
  MultiEdit: "edit",
  Write: "edit",
  NotebookEdit: "edit",
  WebSearch: "web",
  WebFetch: "web",
};

const FAMILY_LABEL: Record<StepFamily, [MessageKey, MessageKey]> = {
  read: ["chatProgressReadOne", "chatProgressReadMany"],
  search: ["chatProgressSearchedOne", "chatProgressSearchedMany"],
  command: ["chatProgressRanOne", "chatProgressRanMany"],
  edit: ["chatProgressEditedOne", "chatProgressEditedMany"],
  web: ["chatProgressWebOne", "chatProgressWebMany"],
};

export function formatCount(n: number): string {
  return new Intl.NumberFormat(intlLocale()).format(n);
}

function countLabel(keys: [MessageKey, MessageKey], n: number): string {
  return t(n === 1 ? keys[0] : keys[1], { n: formatCount(n) });
}

export function isTodoStep(step: TurnStep): step is ToolStep {
  return step.kind === "tool" && step.toolName === TODO_TOOL;
}

// The one line a finished run of steps folds into, in the order the kinds
// first appeared: "Read 3 files, ran 2 commands, 4 other steps".
export function foldedRunLabel(steps: readonly TurnStep[]): string {
  const order: string[] = [];
  const counts = new Map<string, number>();
  let thoughts = 0;
  for (const step of steps) {
    if (step.kind === "thinking") {
      thoughts += 1;
      continue;
    }
    if (step.toolName === TODO_TOOL) continue;
    const key = FAMILY_OF_TOOL[step.toolName] ?? "other";
    if (!counts.has(key)) order.push(key);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const parts = order.map((key) => {
    const n = counts.get(key)!;
    return key === "other"
      ? countLabel(["chatProgressOtherOne", "chatProgressOtherMany"], n)
      : countLabel(FAMILY_LABEL[key as StepFamily], n);
  });
  if (parts.length > 0) return parts.join(t("chatProgressListSeparator"));
  return thoughts > 0 ? t("chatProgressThought") : t("chatProgressUpdatedPlan");
}

export function failedCount(steps: readonly TurnStep[]): number {
  return steps.filter((s) => s.kind === "tool" && s.isError).length;
}

function resultText(result: unknown): string {
  if (typeof result === "string") return result;
  if (Array.isArray(result)) {
    return result
      .map((block) =>
        typeof block === "object" &&
        block !== null &&
        typeof (block as { text?: unknown }).text === "string"
          ? (block as { text: string }).text
          : "",
      )
      .join("\n");
  }
  return "";
}

function nonEmptyLines(text: string): number {
  return text.split("\n").filter((line) => line.trim() !== "").length;
}

// The quiet line under a finished step (Claude Code's "⎿ Read 120 lines").
// Only what is plain to someone who does not code: a size for reads and
// searches, "Failed" for an error (never its raw text); nothing for the rest.
export function stepResultSummary(step: ToolStep): string | null {
  if (step.result === undefined) return null;
  if (step.isError) return t("chatProgressFailed");
  const text = resultText(step.result);
  if (step.toolName === "Read") {
    const n = nonEmptyLines(text);
    return n > 0
      ? countLabel(["chatProgressLinesOne", "chatProgressLinesMany"], n)
      : null;
  }
  if (step.toolName === "Grep" || step.toolName === "Glob") {
    const n = nonEmptyLines(text);
    return n === 0 || /^no (files|matches) found/i.test(text.trim())
      ? t("chatProgressNoResults")
      : countLabel(["chatProgressResultsOne", "chatProgressResultsMany"], n);
  }
  return null;
}

function asTodo(raw: unknown): TodoItem | null {
  if (typeof raw !== "object" || raw === null) return null;
  const item = raw as Record<string, unknown>;
  const status = item.status;
  if (
    typeof item.content !== "string" ||
    (status !== "pending" && status !== "in_progress" && status !== "completed")
  )
    return null;
  return {
    content: item.content,
    activeForm:
      typeof item.activeForm === "string" ? item.activeForm : item.content,
    status,
  };
}

// TodoWrite sends the whole checklist each time, so the newest call is the
// list as it stands.
export function latestTodos(steps: readonly TurnStep[]): TodoItem[] | null {
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i]!;
    if (!isTodoStep(step)) continue;
    const raw = step.args.todos;
    if (!Array.isArray(raw)) return null;
    const todos = raw.map(asTodo).filter((x): x is TodoItem => x !== null);
    return todos.length > 0 ? todos : null;
  }
  return null;
}

export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0)
    return t("chatProgressHours", { h: formatCount(h), m: formatCount(m) });
  if (m > 0)
    return t("chatProgressMinutes", { m: formatCount(m), s: formatCount(s) });
  return t("chatProgressSeconds", { s: formatCount(s) });
}

// How long a finished turn took: from the person's message to the last thing
// the agent sent.
export function turnDurationMs(
  startedAt: string | undefined,
  lastSentAt: string | undefined,
): number | null {
  if (!startedAt || !lastSentAt) return null;
  const ms = Date.parse(lastSentAt) - Date.parse(startedAt);
  return Number.isFinite(ms) && ms >= 0 ? ms : null;
}

// Claude Code's marks: the star of its status line, the elbow before a
// step's result, the sign before a thought. Symbols, not words.
export const MARK = { star: "✻", result: "⎿", thought: "∴" } as const;

// Claude Code's spinner: the star grows, then shrinks back.
export const SPINNER_FRAMES = ["·", "✢", "✳", "✶", "✻", "✽"] as const;

export function spinnerFrame(tick: number): string {
  const n = SPINNER_FRAMES.length;
  const cycle = 2 * n - 2;
  const pos = ((tick % cycle) + cycle) % cycle;
  return SPINNER_FRAMES[pos < n ? pos : cycle - pos]!;
}
