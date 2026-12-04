import type {
  ContentBlock,
  PermissionDecision,
  PermissionRequest,
} from "./agentProtocol";

export type ServerEvent =
  | HelloAckEvent
  | AuthAckEvent
  | SessionReadyEvent
  | UserMessageEvent
  | AssistantMessageEvent
  | ToolResultEvent
  | TaskStatusEvent
  | PermissionRequestEvent
  | PermissionResolvedEvent
  | TurnCompleteEvent
  | StatusEvent
  | SummaryBoundaryEvent
  | HistorySliceEvent
  | ContextStatusEvent
  | ModelSwitchingEvent
  | ModelSwitchedEvent
  | ErrorEvent;

export interface HelloAckEvent {
  type: "hello_ack";
  protocol_version: number;
  capabilities: string[];
  presence_interval_s?: number;
}

interface AuthAckEvent {
  type: "auth_ack";
  status: "ok";
}

interface SessionReadyEvent {
  type: "session_ready";
  session_id: string;
  cwd: string;
  model: string;
  tools: string[];
  permission_mode: string;
}

interface UserMessageSender {
  display: string;
  user_id?: string;
}

interface UserMessageEvent {
  type: "user_message";
  text: string;
  sender?: UserMessageSender;
  sent_at?: string;
  entry_id?: string;
}

interface AssistantMessageEvent {
  type: "assistant_message";
  message_id: string;
  content: ContentBlock[];
  sent_at?: string;
  entry_id?: string;
  // The Agent (Task) call whose delegated role wrote this message; absent on
  // the lead's own messages.
  parent_tool_use_id?: string;
}

interface ToolResultEvent {
  type: "tool_result";
  tool_use_id: string;
  content: string;
  is_error: boolean;
  entry_id?: string;
}

// How a delegated role (or another background task) stands, keyed by the
// tool call that started it: "running" from its start, then the status it
// ended with and the CLI's summary of it.
export interface TaskStatusEvent {
  type: "task_status";
  tool_use_id: string;
  status: "running" | "completed" | "failed" | "stopped";
  summary?: string;
}

interface PermissionRequestEvent {
  type: "permission_request";
  request: PermissionRequest;
}

type RememberOutcome = "saved" | "failed" | "not_requested";

interface PermissionResolvedEvent {
  type: "permission_resolved";
  request_id: string;
  decision: PermissionDecision | { behavior: "canceled" };
  remember_outcome?: RememberOutcome;
}

export interface TurnCompleteEvent {
  type: "turn_complete";
  is_error: boolean;
  num_turns: number;
  duration_ms: number;
}

export interface StatusEvent {
  type: "status";
  state: "idle" | "thinking" | "compacting" | "tool_running";
  detail?: string;
}

interface SummaryBoundaryEvent {
  type: "summary_boundary";
  id: string;
}

export interface HistorySliceEvent {
  type: "history_slice";
  oldest_uuid: string | null;
  has_more: boolean;
  after_entry_id?: string;
}

interface ContextStatusEvent {
  type: "context_status";
  used_fraction: number;
  level: "ok" | "getting_full";
}

interface ModelSwitchingEvent {
  type: "model_switching";
  old: string | null;
  new: string | null;
}

interface ModelSwitchedEvent {
  type: "model_switched";
  model: string | null;
  extended_thinking?: boolean;
}

interface ErrorEvent {
  type: "error";
  message: string;
  fatal: boolean;
  code?: string;
}

export type ClientCommand =
  | HelloCommand
  | AuthCommand
  | UserMessageCommand
  | PermissionResponseCommand
  | InterruptCommand
  | SetSessionOptsCommand;

export interface HelloCommand {
  type: "hello";
  protocol_version: number;
  // This page's build (semver), from <meta name="build-version">.
  build?: string;
}

export interface PresenceCommand {
  type: "presence";
}

// The jti of the bind the pod's POST .../reauth answered: the renewed
// sign-in itself never rides the socket.
export interface AuthCommand {
  type: "auth";
  jti: string;
}

export interface UserMessageCommand {
  type: "user_message";
  text: string;
  // The member asked for a plan only: the turn runs in plan mode.
  plan?: true;
}

interface PermissionResponseCommand {
  type: "permission_response";
  request_id: string;
  decision: PermissionDecision;
}

interface InterruptCommand {
  type: "interrupt";
}

interface SetSessionOptsCommand {
  type: "set_session_opts";
  model?: string;
  extended_thinking?: boolean;
}
