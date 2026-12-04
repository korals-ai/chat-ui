// The chat session pool: one socket per open chat, shared by every pane that
// shows it. The pieces live in ./chatSession/ (types, store, connect, replay,
// reauth, history, presence, reduce); this module holds the pool's lifecycle and
// is the one import path the app and the tests use.
import type {
  ClientCommand,
  StatusEvent,
  UserMessageCommand,
} from "@/types/agentBridge";
import { workspaceKey } from "../auth/accountScope";

import {
  connect,
  holdSend,
  reconnectIntent,
  resume,
  teardown,
} from "./chatSession/connect";
import { BEARER_ROTATED_CLOSE, reauthInPlace } from "./chatSession/reauth";
import { flushEvents } from "./chatSession/replay";
import { entries, freshState, OPEN_CHATS, setState } from "./chatSession/store";
import type {
  ChatSessionState,
  ConnectIntent,
  ConnectionState,
  Listener,
} from "./chatSession/types";

export type {
  ChatEndCause,
  ChatSessionState,
  ConnectionState,
  ContextStatus,
  HistoryPaging,
  SessionInfo,
  TimelineItem,
} from "./chatSession/types";
export { loadOlderHistory } from "./chatSession/history";
export { sendPresenceToOpenSessions } from "./chatSession/presence";
export {
  chatSessionSnapshot,
  getConnectedChatIds,
  subscribeChatSession,
  subscribeConnected,
  subscribeOwnerOnlyRefusal,
  subscribeTurnComplete,
} from "./chatSession/store";

interface AcquireHandle {
  getState(): ChatSessionState;
  subscribe(listener: Listener): () => void;
  send(cmd: ClientCommand): boolean;
  release(): void;
  setStatus(status: StatusEvent["state"]): void;
  pushError(message: string): void;
  kickReconnect(): void;
}

export function acquire(
  chatId: string,
  accessToken: string | null,
  opts?: { initialIntent?: ConnectIntent },
): AcquireHandle {
  let entry = entries.get(chatId);
  let intent: ConnectIntent = opts?.initialIntent ?? "user";
  let carriedSends: UserMessageCommand[] = [];

  if (entry && entry.accessToken !== accessToken) {
    const rotated = entry.accessToken !== null;
    if (rotated && accessToken !== null && reauthInPlace(entry, accessToken)) {
      // Same entry, same socket; nothing else to do.
    } else {
      carriedSends = entry.heldSends.splice(0);
      if (rotated) intent = carriedSends.length > 0 ? "user" : "auto";
      teardown(entry, rotated ? BEARER_ROTATED_CLOSE : undefined);
      entries.delete(chatId);
      entry = undefined;
    }
  }

  if (!entry) {
    entry = {
      chatId,
      state: {
        ...freshState(),
        heldMessages: carriedSends.map((held) => held.text),
      },
      ws: null,
      refCount: 0,
      cancelled: false,
      retryDelay: 1000,
      refusedStarts: 0,
      bound: false,
      sessionReady: false,
      heldSends: carriedSends,
      retryTimer: null,
      accessToken,
      listeners: new Set(),
      seenIds: new Set(),
      messageBlockCounts: new Map(),
      pendingEvents: [],
      flushTimer: null,
      orphanToolResults: new Map(),
      historyPrefetch: null,
      historyPrefetchInFlight: null,
      gapCheckPending: false,
      lastEntryId: null,
      refusedCursor: null,
      replaySlice: null,
      holeFill: null,
      capabilities: new Set(),
      presenceIntervalMs: null,
      lastPresenceSentAt: null,
      authRefused: false,
      renewingSocket: null,
      authSent: [],
    };
    entries.set(chatId, entry);
    connect(entry, intent);
  }

  entry.refCount += 1;

  let released = false;
  const captured = entry;

  return {
    getState: () => captured.state,
    subscribe: (listener: Listener) => {
      captured.listeners.add(listener);
      return () => {
        captured.listeners.delete(listener);
      };
    },
    send: (cmd: ClientCommand) => {
      if (captured.cancelled) return false;
      const ws = captured.ws;
      if (
        cmd.type === "user_message" &&
        !(ws?.readyState === WebSocket.OPEN && captured.sessionReady)
      ) {
        holdSend(captured, cmd);
        return true;
      }
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        resume(captured);
        return false;
      }
      ws.send(JSON.stringify(cmd));
      return true;
    },
    release: () => {
      if (released) return;
      released = true;
      captured.refCount = Math.max(0, captured.refCount - 1);
    },
    setStatus: (status: StatusEvent["state"]) => {
      setState(captured, (prev) => ({ ...prev, status }));
    },
    pushError: (message: string) => {
      setState(captured, (prev) => ({
        ...prev,
        errors: [...prev.errors, message],
      }));
    },
    kickReconnect: () => {
      if (captured.cancelled) return;
      const ws = captured.ws;
      if (
        ws &&
        (ws.readyState === WebSocket.OPEN ||
          ws.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }
      if (captured.retryTimer != null) {
        window.clearTimeout(captured.retryTimer);
        captured.retryTimer = null;
      }
      captured.retryDelay = 1000;
      // The member asked: a chat that stopped after refused starts tries
      // again, with its few retries anew.
      captured.refusedStarts = 0;
      connect(captured, "user");
    },
  };
}

// A chat whose turn is running, whose send is held for a reconnect, or which
// waits on the member's permission answer: a reload would cut it off.
export function hasActiveTurn(): boolean {
  for (const entry of entries.values()) {
    if (entry.cancelled) continue;
    if (
      entry.state.status !== "idle" ||
      entry.heldSends.length > 0 ||
      entry.state.pendingPermission !== null
    )
      return true;
  }
  return false;
}

export function hasPausedSessions(): boolean {
  for (const entry of entries.values()) {
    if (!entry.cancelled && entry.state.connection.state === "paused")
      return true;
  }
  return false;
}

function reconnectAllIn(state: "paused" | "parked"): void {
  for (const entry of entries.values()) {
    if (entry.cancelled) continue;
    if (entry.state.connection.state !== state) continue;
    if (entry.retryTimer != null) {
      window.clearTimeout(entry.retryTimer);
      entry.retryTimer = null;
    }
    entry.retryDelay = 1000;
    connect(entry, reconnectIntent(entry));
  }
}

export function reconnectAllPaused(): void {
  reconnectAllIn("paused");
}

export function probeAllParked(): void {
  reconnectAllIn("parked");
}

export interface PoolEntryDebugView {
  chatId: string;
  socket: "none" | "connecting" | "open" | "closing" | "closed";
  refCount: number;
  bound: boolean;
  sessionReady: boolean;
  retryDelayMs: number;
  refusedStarts: number;
  heldSends: number;
  pendingEvents: number;
  capabilities: string[];
  lastEntryId: string | null;
  authRefused: boolean;
  connection: ConnectionState;
  status: ChatSessionState["status"];
  timelineItems: number;
  pendingPermission: string | null;
  errors: string[];
  notice: string | null;
}

const SOCKET_STATES = ["connecting", "open", "closing", "closed"] as const;

export function poolDebugSnapshot(): PoolEntryDebugView[] {
  return [...entries.values()].map((e) => ({
    chatId: e.chatId,
    socket: e.ws ? (SOCKET_STATES[e.ws.readyState] ?? "closed") : "none",
    refCount: e.refCount,
    bound: e.bound,
    sessionReady: e.sessionReady,
    retryDelayMs: e.retryDelay,
    refusedStarts: e.refusedStarts,
    heldSends: e.heldSends.length,
    pendingEvents: e.pendingEvents.length,
    capabilities: [...e.capabilities],
    lastEntryId: e.lastEntryId,
    authRefused: e.authRefused,
    connection: e.state.connection,
    status: e.state.status,
    timelineItems: e.state.timeline.length,
    pendingPermission: e.state.pendingPermission?.request_id ?? null,
    errors: e.state.errors,
    notice: e.state.notice,
  }));
}

export function hydrateFromSession(accessToken: string | null): void {
  if (!accessToken) return;
  if (typeof window === "undefined") return;
  const key = workspaceKey(OPEN_CHATS);
  let raw: string | null;
  try {
    raw = window.sessionStorage.getItem(key);
    window.sessionStorage.removeItem(key);
  } catch {
    return;
  }
  if (!raw) return;
  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return;
  }
  if (!Array.isArray(saved)) return;
  for (const id of saved) {
    if (typeof id !== "string" || !id) continue;
    if (entries.has(id)) continue;
    const handle = acquire(id, accessToken, { initialIntent: "auto" });
    handle.release();
  }
}

export function __disposeAllForTests(): void {
  for (const entry of entries.values()) teardown(entry);
  entries.clear();
}

export function __flushEventsForTests(): void {
  for (const entry of entries.values()) flushEvents(entry);
}
