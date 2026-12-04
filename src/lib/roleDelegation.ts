// A delegation: the lead hands work to a role (a subagent) through Claude
// Code's Agent tool, called Task before Claude Code 2.1. The role is the
// call's subagent_type: a built-in (general-purpose, Explore) or one the
// provider or team wrote. Its own messages carry the call's id as their
// parent, and task_status frames say how it stands.
import type { TaskState } from "@/lib/chatSession/types";

export const AGENT_TOOL = "Agent";
export const TASK_TOOL = "Task";
const DELEGATION_TOOLS: ReadonlySet<string> = new Set([AGENT_TOOL, TASK_TOOL]);

// The role Claude Code runs when a call names none.
const DEFAULT_ROLE = "general-purpose";

export function isDelegationTool(toolName: string): boolean {
  return DELEGATION_TOOLS.has(toolName);
}

export function isRoleDelegationPart(raw: unknown): boolean {
  if (typeof raw !== "object" || raw === null) return false;
  const part = raw as { type?: unknown; toolName?: unknown };
  return (
    part.type === "tool-call" &&
    typeof part.toolName === "string" &&
    isDelegationTool(part.toolName)
  );
}

function nonEmpty(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

interface RoleCall {
  role: string;
  description: string | null;
}

export function roleCallFromArgs(args: unknown): RoleCall {
  const input =
    typeof args === "object" && args !== null
      ? (args as Record<string, unknown>)
      : {};
  return {
    role: nonEmpty(input.subagent_type) ?? DEFAULT_ROLE,
    description: nonEmpty(input.description),
  };
}

// "background": launched in the background with no live word on it since
// (a replayed chat, or a tab that attached while it ran); never a spinner.
export type RoleRunState =
  | "running"
  | "background"
  | "completed"
  | "failed"
  | "stopped";

// The tool_result of an Agent call that went to the background: launch
// metadata, not the role's outcome (Claude Code 2.1.323).
export function isBackgroundLaunch(result: unknown): boolean {
  return (
    typeof result === "string" &&
    result.trimStart().startsWith("Async agent launched")
  );
}

export function roleRunState(input: {
  result: unknown;
  isError: boolean;
  task: TaskState | undefined;
  turnRunning: boolean;
}): RoleRunState {
  const { result, isError, task, turnRunning } = input;
  if (task && task.status !== "running") return task.status;
  if (task?.status === "running") return "running";
  if (result === undefined) return turnRunning ? "running" : "stopped";
  if (isError) return "failed";
  if (isBackgroundLaunch(result)) return "background";
  return "completed";
}

const HAND_BACK_REPORT = /The report follows:\n([\s\S]*?)(?:\nagentId: |$)/;

// What the role handed back, in plain words: the CLI's summary when there is
// one, else the report a foreground call returned without the harness's
// frame around it, else the role's last words. Never the launch metadata.
export function roleReport(input: {
  result: unknown;
  task: TaskState | undefined;
  lastText: string | null;
}): string | null {
  const { result, task, lastText } = input;
  if (task?.summary) return task.summary;
  if (typeof result === "string" && !isBackgroundLaunch(result)) {
    const framed = HAND_BACK_REPORT.exec(result);
    if (framed) {
      const report = framed[1]!
        .split("\n")
        .map((line) => line.replace(/^ {2}/, ""))
        .join("\n")
        .trim();
      if (report) return report;
    } else if (
      result.trim() !== "" &&
      !result.includes("[Subagent hand-back]") &&
      !result.includes("<tools-used-before-summary>")
    ) {
      return result.trim();
    }
  }
  return lastText;
}
