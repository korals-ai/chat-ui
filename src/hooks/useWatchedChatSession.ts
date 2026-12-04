import { useCallback, useSyncExternalStore } from "react";

import {
  chatSessionSnapshot,
  subscribeChatSession,
  type ChatSessionState,
} from "@/lib/chatSessionPool";

/**
 * A chat's session as the chat pane holds it, or null while nothing holds
 * one. It never opens a socket, so a chat the pane chose not to bind stays
 * unbound.
 */
export function useWatchedChatSession(chatId: string): ChatSessionState | null {
  const subscribe = useCallback(
    (listener: () => void) => subscribeChatSession(chatId, listener),
    [chatId],
  );
  const snapshot = useCallback(() => chatSessionSnapshot(chatId), [chatId]);
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
