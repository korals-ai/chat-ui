import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useAuth } from "react-oidc-context";
import { useQueryClient } from "@tanstack/react-query";

import { freshAccessToken } from "@/auth/freshToken";
import { t } from "@/i18n";
import { isPlanMode } from "@/lib/planMode";

import {
  acquire,
  type ChatSessionState,
  type ConnectionState,
  type ContextStatus,
  type HistoryPaging,
  loadOlderHistory,
  type SessionInfo,
  subscribeOwnerOnlyRefusal,
  type TimelineItem,
} from "@/lib/chatSessionPool";
import type { StatusEvent } from "@/types/agentBridge";
import type {
  PermissionDecision,
  PermissionRequest,
} from "@/types/agentProtocol";

export type { TimelineItem };

export interface UseAgentSession {
  connection: ConnectionState;
  session: SessionInfo | null;
  status: StatusEvent["state"];
  timeline: TimelineItem[];
  pendingPermission: PermissionRequest | null;
  errors: string[];
  notice: string | null;
  noticeCode: string | null;
  rememberNotice: string | null;
  switchingOpts: boolean;
  contextStatus: ContextStatus | null;
  historyPaging: HistoryPaging | null;
  heldMessages: string[];
  loadOlderHistory: () => Promise<void>;
  sendMessage: (text: string) => boolean;
  respondToPermission: (decision: PermissionDecision) => void;
  interrupt: () => void;
  setSessionOpts: (opts: {
    model?: string;
    extended_thinking?: boolean;
  }) => void;
  reconnect: () => void;
}

const IDLE_STATE: ChatSessionState = {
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

type Handle = ReturnType<typeof acquire> | null;

export function useAgentSession(chatId: string | null): UseAgentSession {
  const accessToken = freshAccessToken(useAuth());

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
    return () => {
      next.release();
    };
  }, [chatId, accessToken]);

  const subscribe = useCallback(
    (listener: () => void) => (handle ? handle.subscribe(listener) : () => {}),
    [handle],
  );

  const getSnapshot = useCallback(
    (): ChatSessionState => (handle ? handle.getState() : IDLE_STATE),
    [handle],
  );

  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const qc = useQueryClient();

  useEffect(() => {
    if (!chatId) return;
    return subscribeOwnerOnlyRefusal((refusedChatId) => {
      if (refusedChatId !== chatId) return;
      void qc.invalidateQueries({ queryKey: ["chat", chatId] });
      void qc.invalidateQueries({ queryKey: ["chats"] });
    });
  }, [chatId, qc]);

  const sendMessage = useCallback(
    (text: string): boolean => {
      const trimmed = text.trim();
      if (!trimmed || !handle) return false;
      handle.kickReconnect();
      const plan = chatId !== null && isPlanMode(chatId);
      const sent = handle.send({
        type: "user_message",
        text: trimmed,
        ...(plan ? { plan: true as const } : {}),
      });
      if (!sent) {
        handle.pushError(
          t("chatMessageNotSentConnectionDropped", { text: trimmed }),
        );
        return false;
      }
      if (handle.getState().heldMessages.length === 0) {
        handle.setStatus("thinking");
      }
      return true;
    },
    [handle, chatId],
  );

  const respondToPermission = useCallback(
    (decision: PermissionDecision) => {
      const req = handle?.getState().pendingPermission;
      if (!req || !handle) return;
      handle.kickReconnect();
      const sent = handle.send({
        type: "permission_response",
        request_id: req.request_id,
        decision,
      });
      if (!sent) {
        handle.pushError(t("chatPermissionReplyNotSent"));
      }
    },
    [handle],
  );

  const interrupt = useCallback(() => {
    handle?.send({ type: "interrupt" });
  }, [handle]);

  const setSessionOpts = useCallback(
    (opts: { model?: string; extended_thinking?: boolean }) => {
      if (!handle) return;
      if (opts.model === undefined && opts.extended_thinking === undefined) {
        return;
      }
      handle.send({ type: "set_session_opts", ...opts });
    },
    [handle],
  );

  const reconnect = useCallback(() => {
    handle?.kickReconnect();
  }, [handle]);

  const loadOlder = useCallback(
    (): Promise<void> =>
      chatId ? loadOlderHistory(chatId) : Promise.resolve(),
    [chatId],
  );

  return {
    connection: state.connection,
    session: state.session,
    status: state.status,
    timeline: state.timeline,
    pendingPermission: state.pendingPermission,
    errors: state.errors,
    notice: state.notice,
    noticeCode: state.noticeCode,
    rememberNotice: state.rememberNotice,
    switchingOpts: state.switchingOpts,
    contextStatus: state.contextStatus,
    historyPaging: state.historyPaging,
    heldMessages: state.heldMessages,
    loadOlderHistory: loadOlder,
    sendMessage,
    respondToPermission,
    interrupt,
    setSessionOpts,
    reconnect,
  };
}
