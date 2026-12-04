import { useCallback, useSyncExternalStore } from "react";

// Which open chats have the composer's Plan switch on. While it is on, every
// message the member sends asks for a plan only: the turn runs in Claude
// Code's plan mode, and the workspace refuses every action in it. The
// switch stays on until the member turns it off to run the plan. Kept for
// this tab only.
const planChats = new Set<string>();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function isPlanMode(chatId: string): boolean {
  return planChats.has(chatId);
}

export function setPlanMode(chatId: string, on: boolean): void {
  if (on === planChats.has(chatId)) return;
  if (on) planChats.add(chatId);
  else planChats.delete(chatId);
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePlanMode(chatId: string | null): boolean {
  const snapshot = useCallback(
    () => (chatId === null ? false : planChats.has(chatId)),
    [chatId],
  );
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
