import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { t } from "@/i18n";
import { api } from "@/lib/api";
import { chatQuery } from "@/lib/chatAccess";
import { logger } from "@/lib/log";
import { WORKSPACE_START_TIMEOUT_MS } from "@/lib/workspaceStart";

const log = logger("useChatState");

const POLL_INTERVAL_MS = 1000;

const FAIL_STREAK_NOTICE_THRESHOLD = 6;

type ChatState =
  | "warming_up"
  | "ready"
  | "errored"
  | "denied"
  | "deleted"
  | "not_found";

interface UseChatState {
  state: ChatState | "unknown";
  error: string | null;
  notice: string | null;
  sharers: string[];
  retry: () => void;
}

export function useChatState(chatId: string | null): UseChatState {
  const queryClient = useQueryClient();
  const [state, setState] = useState<ChatState | "unknown">("unknown");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sharers, setSharers] = useState<string[]>([]);
  const failStreakRef = useRef(0);
  const [retryNonce, setRetryNonce] = useState(0);

  const cycleStartedRef = useRef<number>(0);

  const cycleKey = `${chatId}:${retryNonce}`;
  const [prevCycleKey, setPrevCycleKey] = useState(cycleKey);
  if (cycleKey !== prevCycleKey) {
    setPrevCycleKey(cycleKey);
    setState("unknown");
    setError(null);
    setNotice(null);
    setSharers([]);
  }

  useEffect(() => {
    if (!chatId) return;
    cycleStartedRef.current = Date.now();
    failStreakRef.current = 0;
    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const poll = async () => {
      if (cancelled) return;
      try {
        const chat = await api.getChat(chatId);
        if (cancelled) return;
        failStreakRef.current = 0;
        setNotice(null);
        if (chat.state === "ready" || chat.state === undefined) {
          const { queryKey } = chatQuery(chatId);
          await queryClient.cancelQueries({ queryKey });
          if (cancelled) return;
          queryClient.setQueryData(queryKey, chat);
          setState("ready");
          if (intervalId) clearInterval(intervalId);
          intervalId = null;
          return;
        }
        if (chat.state === "error") {
          setState("errored");
          setError(chat.detail ?? t("chatWorkspaceFailedToStart"));
          if (intervalId) clearInterval(intervalId);
          intervalId = null;
          return;
        }
        if (chat.state === "deleted") {
          setState("deleted");
          setError(chat.detail ?? t("chatDeletedNotice"));
          if (intervalId) clearInterval(intervalId);
          intervalId = null;
          return;
        }
        if (chat.state === "not_found") {
          setState("not_found");
          setError(chat.detail ?? t("chatNotInWorkspace"));
          if (intervalId) clearInterval(intervalId);
          intervalId = null;
          return;
        }
        if (chat.state === "denied") {
          setState("denied");
          setSharers(chat.can_share ?? []);
          setError(chat.detail ?? t("chatPrivateToOwner"));
          if (intervalId) clearInterval(intervalId);
          intervalId = null;
          return;
        }
        setState("warming_up");
        if (
          Date.now() - cycleStartedRef.current >=
          WORKSPACE_START_TIMEOUT_MS
        ) {
          setState("errored");
          setError(t("chatWorkspaceStartTimedOut"));
          if (intervalId) clearInterval(intervalId);
          intervalId = null;
        }
      } catch (e) {
        if (cancelled) return;
        log.warn("poll error", e);
        failStreakRef.current += 1;
        if (failStreakRef.current >= FAIL_STREAK_NOTICE_THRESHOLD) {
          setNotice(t("chatWorkspaceStillRetrying"));
        }
        if (
          Date.now() - cycleStartedRef.current >=
          WORKSPACE_START_TIMEOUT_MS
        ) {
          setState("errored");
          setError(t("chatWorkspaceStartTimedOut"));
          if (intervalId) clearInterval(intervalId);
          intervalId = null;
        }
      }
    };

    void poll();
    intervalId = setInterval(poll, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [chatId, retryNonce, queryClient]);

  return {
    state,
    error,
    notice,
    sharers,
    retry: () => {
      setError(null);
      setNotice(null);
      setRetryNonce((n) => n + 1);
    },
  };
}
