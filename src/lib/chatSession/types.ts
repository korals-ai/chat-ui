// The chat session pool's state shapes: what a chat pane reads (ChatSessionState)
// and the pool's own record per open chat (PoolEntry).
import type { ChatHistoryPage } from "@/lib/api";
import type {
  HistorySliceEvent,
  ServerEvent,
  StatusEvent,
  TaskStatusEvent,
  UserMessageCommand,
} from "@/types/agentBridge";
import type { PermissionRequest } from "@/types/agentProtocol";

// A delegated role's own state, from task_status frames.
export interface TaskState {
  status: TaskStatusEvent["status"];
  summary?: string;
}

export type PauseCause = "idle" | "still_watching";

export type TimelineItem =
  | {
      kind: "user";
      id: string;
      // The server's entry id of the prompt (live and replayed alike); a
      // reply's rating is stored under it.
      entryId?: string;
      text: string;
      sender?: { display: string; userId?: string };
      sentAt?: string;
    }
  | {
      kind: "assistant_text";
      id: string;
      messageId: string;
      text: string;
      sentAt?: string;
      parentToolUseId?: string;
    }
  | {
      kind: "thinking";
      id: string;
      messageId: string;
      text: string;
      sentAt?: string;
      parentToolUseId?: string;
    }
  | {
      kind: "tool";
      id: string;
      messageId: string;
      name: string;
      input: Record<string, unknown>;
      result?: { content: string; isError: boolean };
      sentAt?: string;
      // Set on a delegated role's own items: the Agent (Task) call it runs under.
      parentToolUseId?: string;
      // Set on an Agent (Task) call once a task_status names it.
      task?: TaskState;
    }
  | {
      kind: "summary_marker";
      id: string;
    };

export interface SessionInfo {
  sessionId: string;
  cwd: string;
  model: string;
  tools: string[];
  permissionMode: string;
}

export interface ContextStatus {
  usedFraction: number;
  level: "ok" | "getting_full";
}

export type ConnectionState =
  | { state: "idle" }
  | { state: "connecting" }
  | { state: "open" }
  | { state: "warming_up"; reason: string }
  | { state: "denied"; reason: string }
  | { state: "deleted"; reason: string }
  | { state: "not_found"; reason: string }
  | { state: "ended"; reason: ChatEndCause }
  | { state: "parked"; reason: string }
  | { state: "paused"; reason: PauseCause }
  | { state: "closed"; reason: string };

// Closes after which the chat cannot come back on its own, told apart by
// reason: the workspace was deleted (4410, not the chat), or its storage was
// lost (4409). Any other reason on those codes keeps its usual handling.
export type ChatEndCause = "tenant_gone" | "storage_lost" | "update_required";

export interface HistoryPaging {
  cursor: string | null;
  hasMore: boolean;
  loading: boolean;
}

export interface ChatSessionState {
  connection: ConnectionState;
  session: SessionInfo | null;
  status: StatusEvent["state"];
  timeline: TimelineItem[];
  historyPaging: HistoryPaging | null;
  pendingPermission: PermissionRequest | null;
  errors: string[];
  notice: string | null;
  // The server code of the frame the notice came from, when one did: the
  // chat pane words a credit_required notice by the credit gate's reason.
  noticeCode: string | null;
  rememberNotice: string | null;
  switchingOpts: boolean;
  contextStatus: ContextStatus | null;
  heldMessages: string[];
}

export type Listener = () => void;

export interface PoolEntry {
  chatId: string;
  state: ChatSessionState;
  ws: WebSocket | null;
  refCount: number;
  cancelled: boolean;
  retryDelay: number;
  retryTimer: number | null;
  // Starts the pod refused in a row (a fatal start_failed frame, then the
  // close). A session_ready or the member's own reconnect makes it zero.
  refusedStarts: number;
  bound: boolean;
  sessionReady: boolean;
  heldSends: UserMessageCommand[];
  accessToken: string | null;
  listeners: Set<Listener>;
  seenIds: Set<string>;
  messageBlockCounts: Map<string, number>;
  pendingEvents: ServerEvent[];
  flushTimer: number | null;
  orphanToolResults: Map<string, { content: string; isError: boolean }>;
  historyPrefetch: { cursor: string; page: ChatHistoryPage } | null;
  historyPrefetchInFlight: { cursor: string; done: Promise<void> } | null;
  gapCheckPending: boolean;
  lastEntryId: string | null;
  refusedCursor: string | null;
  replaySlice: HistorySliceEvent | null;
  holeFill: { queue: ServerEvent[] } | null;
  capabilities: Set<string>;
  presenceIntervalMs: number | null;
  lastPresenceSentAt: number | null;
  authRefused: boolean;
  // The socket whose sign-in renewal is at the edge right now: a rotation
  // landing meanwhile only stores its token, and that renewal re-runs on it.
  renewingSocket: WebSocket | null;
  // The tokens whose renewals' auth frames are on the socket, oldest first:
  // the pod answers them in order, and each auth_ack makes its token the one
  // the socket is open with.
  authSent: string[];
}

export type ConnectIntent = "user" | "auto";
