// The pool's shared state: the open entries, their listeners, and setState,
// which notifies a chat's watchers and the connected-chats watchers.
import type { TurnCompleteEvent } from "@/types/agentBridge";
import { workspaceKey } from "@/auth/accountScope";

import type { ChatSessionState, Listener, PoolEntry } from "./types";

const entryListeners = new Set<Listener>();

// Tells watchers (subscribeChatSession) when a chat's entry comes or goes.

class EntryMap extends Map<string, PoolEntry> {
  override set(chatId: string, entry: PoolEntry): this {
    super.set(chatId, entry);
    for (const fn of entryListeners) fn();
    return this;
  }
  override delete(chatId: string): boolean {
    const had = super.delete(chatId);
    if (had) for (const fn of entryListeners) fn();
    return had;
  }
  override clear(): void {
    super.clear();
    for (const fn of entryListeners) fn();
  }
}

export const entries = new EntryMap();

const connectedListeners = new Set<Listener>();

/**
 * Watches a chat's session without opening one: the listener fires on the
 * session's changes while some other holder (the chat pane) keeps it open,
 * and when that session comes or goes.
 */
export function subscribeChatSession(
  chatId: string,
  listener: Listener,
): () => void {
  let watched: PoolEntry | undefined;
  const follow = () => {
    const next = entries.get(chatId);
    if (next === watched) return;
    watched?.listeners.delete(listener);
    watched = next;
    watched?.listeners.add(listener);
  };
  const onEntries = () => {
    follow();
    listener();
  };
  entryListeners.add(onEntries);
  follow();
  return () => {
    entryListeners.delete(onEntries);
    watched?.listeners.delete(listener);
  };
}

export function chatSessionSnapshot(chatId: string): ChatSessionState | null {
  return entries.get(chatId)?.state ?? null;
}

type TurnCompleteListener = (chatId: string, event: TurnCompleteEvent) => void;

export const turnCompleteListeners = new Set<TurnCompleteListener>();

export function subscribeTurnComplete(
  listener: TurnCompleteListener,
): () => void {
  turnCompleteListeners.add(listener);
  return () => {
    turnCompleteListeners.delete(listener);
  };
}

type OwnerOnlyRefusalListener = (chatId: string) => void;

export const ownerOnlyRefusalListeners = new Set<OwnerOnlyRefusalListener>();

export function subscribeOwnerOnlyRefusal(
  listener: OwnerOnlyRefusalListener,
): () => void {
  ownerOnlyRefusalListeners.add(listener);
  return () => {
    ownerOnlyRefusalListeners.delete(listener);
  };
}

let cachedConnectedIds: string[] = [];

// The chats a reload reopens, kept per user and tenant: a chat id names a
// chat only within its tenant, and only for the user who had it open.
export const OPEN_CHATS = "chatPool.openChats";

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", () => {
    if (cachedConnectedIds.length === 0) return;
    const key = workspaceKey(OPEN_CHATS);
    try {
      window.sessionStorage.setItem(key, JSON.stringify(cachedConnectedIds));
    } catch {
      // Quota/privacy-mode failure — no rehydration on this refresh.
    }
  });
}

function emit(entry: PoolEntry): void {
  for (const fn of entry.listeners) fn();
}

function emitConnectedChange(): void {
  cachedConnectedIds = computeConnectedIds();
  for (const fn of connectedListeners) fn();
}

function computeConnectedIds(): string[] {
  const out: string[] = [];
  for (const entry of entries.values()) {
    if (entry.state.connection.state === "open") out.push(entry.chatId);
  }
  return out;
}

export function freshState(): ChatSessionState {
  return {
    connection: { state: "idle" },
    session: null,
    status: "idle",
    timeline: [],
    historyPaging: null,
    pendingPermission: null,
    errors: [],
    notice: null,
    noticeCode: null,
    rememberNotice: null,
    switchingOpts: false,
    contextStatus: null,
    heldMessages: [],
  };
}

export function isLive(entry: PoolEntry): boolean {
  return !entry.cancelled && entries.get(entry.chatId) === entry;
}

export function setState(
  entry: PoolEntry,
  update: (prev: ChatSessionState) => ChatSessionState,
): void {
  const prevConnected = entry.state.connection.state === "open";
  entry.state = update(entry.state);
  emit(entry);
  const nextConnected = entry.state.connection.state === "open";
  if (prevConnected !== nextConnected) emitConnectedChange();
}

export function getConnectedChatIds(): string[] {
  return cachedConnectedIds;
}

export function subscribeConnected(listener: Listener): () => void {
  connectedListeners.add(listener);
  return () => {
    connectedListeners.delete(listener);
  };
}
