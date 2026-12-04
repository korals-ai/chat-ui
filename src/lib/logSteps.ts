import { isCoBrowseToolName } from "@/cobrowse/protocol/protocol";
import type { TimelineItem } from "@/lib/chatSessionPool";
import { ASK_USER_QUESTION_TOOL } from "@/lib/askUserQuestion";
import { workspaceRelativePath } from "@/lib/fileOps";
import { PROPOSE_PROVIDER_TOOL } from "@/lib/proposeProvider";
import { PROPOSE_SCHEDULE_TOOL } from "@/lib/proposeSchedule";
import {
  isDelegationTool,
  roleReport,
  roleRunState,
  type RoleRunState,
} from "@/lib/roleDelegation";
import { describeToolCall } from "@/lib/toolActivityLabels";

export type LogKind = "terminal" | "editor" | "browser" | "search" | "tool";

type LogStepState = "running" | "done" | "failed" | "stopped";

export interface LogStep {
  id: string;
  kind: LogKind;
  toolName: string;
  input: Record<string, unknown>;
  output: string | null;
  state: LogStepState;
  label: string;
  /** Workspace-relative path of the file the step touched, if any. */
  path: string | null;
  sentAt: string | null;
}

const TERMINAL_TOOLS = new Set(["Bash", "BashOutput", "KillShell"]);
const EDITOR_TOOLS = new Set([
  "Read",
  "Edit",
  "MultiEdit",
  "Write",
  "NotebookEdit",
]);
const SEARCH_TOOLS = new Set(["Grep", "Glob", "WebSearch", "WebFetch"]);
// Cards the chat already draws as their own UI, not work the log lists.
const NOT_LOGGED = new Set([
  ASK_USER_QUESTION_TOOL,
  PROPOSE_SCHEDULE_TOOL,
  PROPOSE_PROVIDER_TOOL,
  "TodoWrite",
]);

function kindFor(toolName: string): LogKind {
  if (TERMINAL_TOOLS.has(toolName)) return "terminal";
  if (EDITOR_TOOLS.has(toolName)) return "editor";
  if (SEARCH_TOOLS.has(toolName)) return "search";
  if (isCoBrowseToolName(toolName)) return "browser";
  return "tool";
}

function pathOf(input: Record<string, unknown>): string | null {
  const raw = input.file_path ?? input.notebook_path;
  if (typeof raw !== "string" || raw === "") return null;
  const rel = workspaceRelativePath(raw);
  return rel === "" || rel.startsWith("/") ? null : rel;
}

function stateOf(
  item: Extract<TimelineItem, { kind: "tool" }>,
  turnRunning: boolean,
): LogStepState {
  if (item.result) return item.result.isError ? "failed" : "done";
  return turnRunning ? "running" : "stopped";
}

const LOG_STATE_OF_ROLE: Record<RoleRunState, LogStepState> = {
  running: "running",
  background: "done",
  completed: "done",
  failed: "failed",
  stopped: "stopped",
};

// A hand-off to a role logs the role's state and report, never the CLI's
// launch metadata or its hand-back frame.
function roleStep(
  item: Extract<TimelineItem, { kind: "tool" }>,
  timeline: readonly TimelineItem[],
  turnRunning: boolean,
): { output: string | null; state: LogStepState } {
  let lastText: string | null = null;
  for (const other of timeline) {
    if (other.kind === "assistant_text" && other.parentToolUseId === item.id)
      lastText = other.text;
  }
  const result = item.result?.content;
  return {
    output: roleReport({ result, task: item.task, lastText }),
    state:
      LOG_STATE_OF_ROLE[
        roleRunState({
          result,
          isError: item.result?.isError === true,
          task: item.task,
          turnRunning,
        })
      ],
  };
}

/** The chat's tool calls as log steps, oldest first. */
export function logSteps(
  timeline: readonly TimelineItem[],
  turnRunning: boolean,
): LogStep[] {
  const steps: LogStep[] = [];
  for (const item of timeline) {
    if (item.kind !== "tool" || NOT_LOGGED.has(item.name)) continue;
    const { output, state } = isDelegationTool(item.name)
      ? roleStep(item, timeline, turnRunning)
      : {
          output: item.result ? item.result.content : null,
          state: stateOf(item, turnRunning),
        };
    steps.push({
      id: item.id,
      kind: kindFor(item.name),
      toolName: item.name,
      input: item.input,
      output,
      state,
      label: describeToolCall(item.name, item.input),
      path: pathOf(item.input),
      sentAt: item.sentAt ?? null,
    });
  }
  return steps;
}

/** A row's title: the command itself for a shell step, else its label. */
export function stepTitle(step: LogStep): string {
  const command = step.input.command;
  return (
    (step.kind === "terminal" && typeof command === "string" && command) ||
    step.label
  );
}
