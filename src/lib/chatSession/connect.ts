// One chat socket: open, hello, close handling (pause, park, end, deny,
// not found), the jittered backoff, the few retries of a refused start, and
// the sends held until the session is ready.
import { t } from "@/i18n";
import { reportUpdateRequired, runningBuildVersion } from "@/lib/appUpdate";
import { logger } from "@/lib/log";
import { wsBase } from "@/lib/runtimeConfig";
import type {
  HelloCommand,
  ServerEvent,
  UserMessageCommand,
} from "@/types/agentBridge";
import { tenantSubprotocols } from "@/auth/activeTenant";

import { cursorFor } from "./entryKeys";
import { presenceIntervalMs } from "./presence";
import { bufferEvent, flushEvents } from "./replay";
import { setState } from "./store";
import type {
  ChatEndCause,
  ConnectIntent,
  PauseCause,
  PoolEntry,
} from "./types";

const log = logger("chatPool");

// The workspace has no chat with this id: another workspace's chat, or one
// nobody created. Final: reconnecting cannot make it exist.
const CHAT_NOT_FOUND_CLOSE_CODE = 4404;

// The pod refused this build: it is below the install's minimum. Final until
// the page loads a newer build.
const UPDATE_REQUIRED_CLOSE_CODE = 4426;

function chatEndCause(ev: CloseEvent): ChatEndCause | null {
  if (ev.code === 4410 && ev.reason === "tenant_gone") return "tenant_gone";
  if (ev.code === 4409 && ev.reason === "storage_lost") return "storage_lost";
  if (ev.code === UPDATE_REQUIRED_CLOSE_CODE) return "update_required";
  return null;
}

const SESSION_PROTOCOL_VERSION = 1;
const RETRY_CEILING_MS = 10_000;
// The dispatcher already holds a warming socket for its warming budget before
// closing 4503 warming_up, so a long client backoff only adds wait after the
// pod is Ready. The retry keeps a user connect's intent: the wake it started
// is still running, and an auto connect is refused as parked until the pod is
// up.
const WARMING_RETRY_CEILING_MS = 2_000;

const BAD_CURSOR_CLOSE_CODE = 4400;
const SUBSCRIBER_LAGGED_CLOSE_CODE = 4429;

const SERVER_PAUSE_CLOSE_CODES: Readonly<Record<number, PauseCause>> = {
  4540: "idle",
  4542: "still_watching",
};

const PRE_CLOSE_FRAME_TYPES = new Set(["warming_up", "parked", "error"]);

function isPreCloseFrame(event: ServerEvent): boolean {
  return PRE_CLOSE_FRAME_TYPES.has(event.type);
}

// A refused start: a fatal error frame with this code, then the close. The
// frame does not say why, so a refusal that will pass on its own (a start
// that timed out) and one that never will (the chat's agent role was
// deleted) look the same here. Each gets this many automatic retries in a
// row; after them the next connect is the member's (kickReconnect).
const START_REFUSED_ERROR_CODE = "start_failed";
const REFUSED_START_RETRIES = 4;
// The first of those retries waits this long and each later one twice the
// one before (1 s, 2 s, 4 s, 8 s), jittered like every retry. The wait
// follows the count of refusals, not entry.retryDelay: the pod replays the
// chat's history before it tries the start, and those frames reset that
// delay on every attempt.
const REFUSED_START_FIRST_RETRY_MS = 1_000;

function startRefusalMessage(event: ServerEvent): string | null {
  return event.type === "error" &&
    event.fatal &&
    event.code === START_REFUSED_ERROR_CODE
    ? event.message
    : null;
}

function jittered(delayMs: number): number {
  return delayMs * (0.5 + Math.random() * 0.5);
}

function buildAgentWsUrl(
  chatId: string,
  intent: ConnectIntent,
  afterEntryId: string | null,
): string {
  const url = `${wsBase()}/api/chats/${chatId}/agent?intent=${intent}`;
  return afterEntryId === null
    ? url
    : `${url}&after_entry_id=${encodeURIComponent(afterEntryId)}`;
}

export function connect(entry: PoolEntry, intent: ConnectIntent): void {
  if (entry.cancelled) return;
  setState(entry, (prev) => ({ ...prev, connection: { state: "connecting" } }));

  let openedWith = entry.accessToken;
  entry.authRefused = false;
  const subprotocols = openedWith
    ? [`bearer.${openedWith}`, ...tenantSubprotocols()]
    : undefined;
  const ws = new WebSocket(
    buildAgentWsUrl(entry.chatId, intent, cursorFor(entry)),
    subprotocols,
  );
  entry.ws = ws;
  entry.bound = false;
  entry.sessionReady = false;
  entry.capabilities = new Set();
  entry.presenceIntervalMs = null;
  entry.lastPresenceSentAt = null;
  entry.authSent = [];
  // The message of the start refusal this socket carried, if it carried one.
  let startRefusal: string | null = null;

  ws.onopen = () => {
    if (entry.cancelled) {
      ws.close();
      return;
    }
    setState(entry, (prev) => ({
      ...prev,
      connection: { state: "open" },
      errors: [],
    }));
    const build = runningBuildVersion(document);
    const hello: HelloCommand = {
      type: "hello",
      protocol_version: SESSION_PROTOCOL_VERSION,
      ...(build !== null && { build }),
    };
    ws.send(JSON.stringify(hello));
  };

  ws.onclose = (ev) => {
    if (entry.cancelled || entry.ws !== ws) return;
    flushEvents(entry);
    if (ev.code === 4401) {
      if (entry.accessToken !== null && entry.accessToken !== openedWith) {
        reconnectWithRenewedToken(entry);
        return;
      }
      entry.authRefused = true;
    }
    if (ev.code === BAD_CURSOR_CLOSE_CODE) {
      log.warn(
        "chat %s cursor refused (4400 %s); reconnecting without it",
        entry.chatId,
        ev.reason,
      );
      entry.refusedCursor = entry.lastEntryId;
    }
    const serverPause = SERVER_PAUSE_CLOSE_CODES[ev.code];
    if (serverPause !== undefined) {
      log.info(
        "chat %s paused by the dispatcher (%d %s)",
        entry.chatId,
        ev.code,
        serverPause,
      );
      setState(entry, (prev) => ({
        ...prev,
        status: "idle",
        connection: { state: "paused", reason: serverPause },
      }));
      failHeldSends(entry, serverPause);
      return;
    }
    const endCause = chatEndCause(ev);
    if (endCause === "update_required") reportUpdateRequired();
    if (endCause !== null) {
      log.warn("chat %s ended (%d %s)", entry.chatId, ev.code, endCause);
      setState(entry, (prev) => ({
        ...prev,
        status: "idle",
        connection: { state: "ended", reason: endCause },
      }));
    } else if (ev.code === 4503) {
      setState(entry, (prev) => ({
        ...prev,
        status: "idle",
        connection: { state: "warming_up", reason: ev.reason || "warming_up" },
      }));
    } else if (ev.code === 4403) {
      log.warn("chat %s bind denied (4403): %s", entry.chatId, ev.reason);
      setState(entry, (prev) => ({
        ...prev,
        status: "idle",
        connection: { state: "denied", reason: ev.reason || "not_authorized" },
      }));
    } else if (ev.code === 4504) {
      setState(entry, (prev) => ({
        ...prev,
        status: "idle",
        connection: { state: "parked", reason: ev.reason || "idle_parked" },
      }));
    } else if (ev.code === 4410) {
      log.info("chat %s closed: deleted (4410)", entry.chatId);
      setState(entry, (prev) => ({
        ...prev,
        status: "idle",
        connection: { state: "deleted", reason: ev.reason || "chat_deleted" },
      }));
    } else if (ev.code === CHAT_NOT_FOUND_CLOSE_CODE) {
      log.warn(
        "chat %s is not in this workspace (4404 %s)",
        entry.chatId,
        ev.reason,
      );
      setState(entry, (prev) => ({
        ...prev,
        status: "idle",
        connection: {
          state: "not_found",
          reason: ev.reason || "chat_not_found",
        },
      }));
    } else {
      setState(entry, (prev) => ({
        ...prev,
        status: "idle",
        connection: {
          state: "closed",
          reason: ev.reason || `code ${ev.code}`,
        },
        notice:
          ev.code === 4413
            ? (prev.notice ?? t("chatWorkspaceAtCapacity"))
            : ev.code === SUBSCRIBER_LAGGED_CLOSE_CODE
              ? t("chatReconnecting")
              : prev.notice,
        noticeCode:
          ev.code === SUBSCRIBER_LAGGED_CLOSE_CODE ||
          (ev.code === 4413 && prev.notice === null)
            ? null
            : prev.noticeCode,
      }));
    }
    if (
      ev.code === 4401 ||
      ev.code === 4402 ||
      ev.code === 4403 ||
      ev.code === CHAT_NOT_FOUND_CLOSE_CODE ||
      ev.code === 4409 ||
      ev.code === 4410 ||
      ev.code === UPDATE_REQUIRED_CLOSE_CODE ||
      ev.code === 4431 ||
      ev.code === 4504
    ) {
      failHeldSends(entry, ev.reason || `code ${ev.code}`);
      return;
    }
    if (startRefusal !== null) {
      entry.refusedStarts += 1;
      if (entry.refusedStarts > REFUSED_START_RETRIES) {
        log.warn(
          "chat %s start refused %d times in a row; waiting for the member",
          entry.chatId,
          entry.refusedStarts,
        );
        // The banner shows the last error, and this adds one: the reason is
        // the refusal's own message, so it stays on screen.
        failHeldSends(entry, startRefusal);
        return;
      }
      entry.retryTimer = window.setTimeout(
        () => connect(entry, reconnectIntent(entry)),
        jittered(REFUSED_START_FIRST_RETRY_MS * 2 ** (entry.refusedStarts - 1)),
      );
      return;
    }
    const warming = ev.code === 4503 && ev.reason === "warming_up";
    const ceiling = warming ? WARMING_RETRY_CEILING_MS : RETRY_CEILING_MS;
    const retryIntent: ConnectIntent =
      warming && intent === "user" ? "user" : reconnectIntent(entry);
    entry.retryDelay = Math.min(entry.retryDelay, ceiling);
    entry.retryTimer = window.setTimeout(
      () => connect(entry, retryIntent),
      jittered(entry.retryDelay),
    );
    entry.retryDelay = Math.min(entry.retryDelay * 2, ceiling);
  };

  ws.onerror = () => {
    // onclose fires next; nothing to do here.
  };

  ws.onmessage = (ev) => {
    if (entry.cancelled) return;
    let event: ServerEvent;
    try {
      event = JSON.parse(ev.data) as ServerEvent;
    } catch {
      return;
    }
    if (event.type === "hello_ack") {
      entry.capabilities = new Set(
        Array.isArray(event.capabilities) ? event.capabilities : [],
      );
      entry.presenceIntervalMs = presenceIntervalMs(entry.capabilities, event);
      return;
    }
    if (event.type === "session_ready") {
      entry.refusedStarts = 0;
      if (!entry.sessionReady) {
        entry.sessionReady = true;
        deliverHeldSends(entry, ws);
      }
    }
    startRefusal = startRefusalMessage(event) ?? startRefusal;
    if (event.type === "auth_ack") {
      const renewedWith = entry.authSent.shift();
      if (renewedWith !== undefined) openedWith = renewedWith;
      log.info("chat %s sign-in renewed on the open socket", entry.chatId);
      return;
    }
    if (!entry.bound && !isPreCloseFrame(event)) {
      entry.bound = true;
      entry.retryDelay = 1000;
    }
    bufferEvent(entry, event);
  };
}

export function reconnectIntent(entry: PoolEntry): ConnectIntent {
  return entry.heldSends.length > 0 ? "user" : "auto";
}

export function holdSend(entry: PoolEntry, cmd: UserMessageCommand): void {
  entry.heldSends.push(cmd);
  setState(entry, (prev) => ({
    ...prev,
    heldMessages: entry.heldSends.map((held) => held.text),
  }));
  resume(entry);
}

function deliverHeldSends(entry: PoolEntry, ws: WebSocket): void {
  if (entry.heldSends.length === 0) return;
  const held = entry.heldSends.splice(0);
  for (const cmd of held) ws.send(JSON.stringify(cmd));
  log.info("chat %s delivered %d held send(s)", entry.chatId, held.length);
  setState(entry, (prev) => ({
    ...prev,
    status: "thinking",
    heldMessages: [],
  }));
}

function failHeldSends(entry: PoolEntry, reason: string): void {
  if (entry.heldSends.length === 0) return;
  const held = entry.heldSends.splice(0);
  log.warn(
    "chat %s dropped %d held send(s) on a no-retry close (%s)",
    entry.chatId,
    held.length,
    reason,
  );
  setState(entry, (prev) => ({
    ...prev,
    heldMessages: [],
    errors: [
      ...prev.errors,
      t("chatHeldMessagesNotSent", {
        reason,
        text: held.map((cmd) => t("chatQuoted", { text: cmd.text })).join(" "),
      }),
    ],
  }));
}

export function teardown(
  entry: PoolEntry,
  close?: { code: number; reason: string },
): void {
  flushEvents(entry);
  entry.cancelled = true;
  if (entry.retryTimer != null) window.clearTimeout(entry.retryTimer);
  entry.retryTimer = null;
  const ws = entry.ws;
  entry.ws = null;
  if (close) ws?.close(close.code, close.reason);
  else ws?.close();
}

export function resume(entry: PoolEntry): void {
  if (entry.cancelled) return;
  const s = entry.state.connection.state;
  if (s !== "parked" && s !== "paused") return;
  if (entry.retryTimer != null) {
    window.clearTimeout(entry.retryTimer);
    entry.retryTimer = null;
  }
  entry.retryDelay = 1000;
  connect(entry, "user");
}

export function reconnectWithRenewedToken(entry: PoolEntry): void {
  setState(entry, (prev) => ({ ...prev, errors: [] }));
  connect(entry, reconnectIntent(entry));
}
