import { useCallback, useEffect, useMemo, useState } from "react";
import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  acquire,
  type ChatSessionState,
  type TimelineItem,
} from "@/lib/chatSessionPool";
import { chatQuery } from "@/lib/chatAccess";
import type { Chat } from "@/types";
import { isCoBrowseToolName } from "@cobrowse/protocol";
import { helpReason, isAskForHelpTool } from "@/lib/askForHelp";

type Handle = ReturnType<typeof acquire> | null;

export interface CoBrowseActivity {
  /** Stable id of the latest turn that used the browser: its first browser
   *  tool_use id (server-issued, so it survives a reload). */
  browserTurn: string | null;
  /** That turn is the chat's latest turn and it is still running. */
  live: boolean;
  /** The reason of that live turn's unanswered ask_for_help. */
  help: string | null;
}

const NONE: CoBrowseActivity = { browserTurn: null, live: false, help: null };

export function coBrowseActivity(
  timeline: readonly TimelineItem[],
  status: ChatSessionState["status"],
): CoBrowseActivity {
  let browserTurn: string | null = null;
  let currentTurn: string | null = null;
  let latest = false;
  let help: string | null = null;
  for (const item of timeline) {
    if (item.kind === "user") {
      currentTurn = null;
      latest = false;
      help = null;
    } else if (item.kind === "tool" && isCoBrowseToolName(item.name)) {
      currentTurn ??= item.id;
      browserTurn = currentTurn;
      latest = true;
      if (isAskForHelpTool(item.name))
        help = item.result === undefined ? helpReason(item.input) : null;
    }
  }
  const live = latest && status !== "idle";
  return { browserTurn, live, help: live ? help : null };
}

// A chat is bound only once its workspace answered it ready: an id from the
// URL may be another workspace's chat, and binding it here must not wait on
// the server to refuse it.
export function readyChatId(
  chatId: string | null,
  chat: Chat | undefined,
): string | null {
  if (chatId === null || chat === undefined) return null;
  return chat.state === undefined || chat.state === "ready" ? chatId : null;
}

export function useCoBrowseActive(
  urlChatId: string | null,
  accessToken: string | null,
): CoBrowseActivity {
  const { data: chat } = useQuery({
    ...chatQuery(urlChatId ?? ""),
    enabled: false,
  });
  const chatId = readyChatId(urlChatId, chat);
  const [handle, setHandle] = useState<Handle>(null);

  useEffect(() => {
    if (!chatId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHandle(null);
      return;
    }
    if (!accessToken) return;
    const next = acquire(chatId, accessToken);
    setHandle(next);
    return () => next.release();
  }, [chatId, accessToken]);

  const subscribe = useCallback(
    (listener: () => void) => (handle ? handle.subscribe(listener) : () => {}),
    [handle],
  );

  // A string snapshot keeps useSyncExternalStore's identity check cheap.
  const getSnapshot = useCallback((): string => {
    if (!handle) return "";
    const state = handle.getState();
    const a = coBrowseActivity(state.timeline, state.status);
    return a.browserTurn ? JSON.stringify(a) : "";
  }, [handle]);

  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return useMemo(
    () => (snap ? (JSON.parse(snap) as CoBrowseActivity) : NONE),
    [snap],
  );
}
