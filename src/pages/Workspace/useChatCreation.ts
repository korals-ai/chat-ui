import { useCallback, useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { AuthContextProps } from "react-oidc-context";
import type { NavigateFunction } from "react-router-dom";

import { decideAuthGate } from "@/auth/authGateDecision";
import { framedByAnotherSite } from "@/auth/signInTab";
import { createdWithoutAgent } from "@/hooks/useChatAgent";
import { t } from "@/i18n";
import { api } from "@/lib/api";
import { saveLandingDraft } from "@/lib/composerDrafts";
import { notifyFirstTeamChat } from "@/lib/firstShareNotice";
import { logger } from "@/lib/log";
import {
  stashPendingFirstMessage,
  takePendingFirstMessage,
} from "@/lib/pendingFirstMessage";

import type { ComposerSubmitOptions } from "./EmptyChatState";
import type { WorkspaceNav, WorkspaceView } from "./navParams";

function deriveChatName(prompt: string): string {
  const firstLine = prompt.split(/\r?\n/, 1)[0] ?? "";
  const cleaned = firstLine
    .replace(/\s+/g, " ")
    .replace(/\//g, " ")
    .trim()
    .slice(0, 60)
    .trim();
  return cleaned || "New chat";
}

interface ChatCreationInput {
  auth: AuthContextProps;
  ready: boolean;
  authSettling: boolean;
  recoverSession: () => Promise<void>;
  signUp: () => void;
  sendBlocked: boolean;
  navigate: NavigateFunction;
  requireCanStartNewChat: () => boolean;
  selectChat: (chatId: string | null) => void;
  activeChatId: string | null;
  activeView: WorkspaceView | null;
  setNav: (updates: Partial<WorkspaceNav>, replace?: boolean) => void;
  setCreateError: Dispatch<SetStateAction<string | null>>;
}

// Owns starting a chat: "New chat" (or a shake of the empty composer when
// one is already shown), creating a chat inline from the first message, the
// message stashed across sign-in, and the first message shown as pending
// until the new chat's pane sends it. The inline error (`createError`) stays
// in the Workspace, because opening another chat clears it.
export function useChatCreation({
  auth,
  ready,
  authSettling,
  recoverSession,
  signUp,
  sendBlocked,
  navigate,
  requireCanStartNewChat,
  selectChat,
  activeChatId,
  activeView,
  setNav,
  setCreateError,
}: ChatCreationInput) {
  const [emptyStateKey, setEmptyStateKey] = useState(0);
  const [pendingByChat, setPendingByChat] = useState<Record<string, string>>(
    {},
  );
  const [startingMessage, setStartingMessage] = useState<string | null>(null);
  const [composerShakeSignal, setComposerShakeSignal] = useState(0);

  const handleNewChat = useCallback(
    (initialMessage?: string) => {
      if (!requireCanStartNewChat()) return;
      if (activeChatId == null && activeView === null && !initialMessage) {
        setComposerShakeSignal((n) => n + 1);
        return;
      }
      selectChat(null);
    },
    [requireCanStartNewChat, selectChat, activeChatId, activeView],
  );

  // The landing mounts again with this text (and the picked agent), unsent.
  const giveBackToComposer = useCallback(
    (text: string, opts: ComposerSubmitOptions) => {
      saveLandingDraft({
        text,
        visibility: opts.visibility,
        agent: opts.agent,
      });
      setEmptyStateKey((k) => k + 1);
    },
    [],
  );

  const createChatInline = useCallback(
    async (trimmed: string, opts: ComposerSubmitOptions) => {
      setNav({ chatId: null }, true);
      setStartingMessage(trimmed);
      // ChatGPT / Claude: keep the text (and the picked agent) in the
      // composer and say so inline, rather than a full form that asks for
      // what was already chosen.
      const giveComposerBack = (message: string) => {
        setStartingMessage(null);
        setCreateError(message);
        giveBackToComposer(trimmed, opts);
      };
      try {
        const chat = await api.createChat({
          id: crypto.randomUUID(),
          name: deriveChatName(trimmed),
          model: opts.model,
          extended_thinking: opts.intelligence === "extended",
          memory_enabled: opts.memoryEnabled,
          visibility: opts.visibility,
          ...(opts.agent !== null && { agent: opts.agent }),
        });
        if (createdWithoutAgent(chat, opts.agent)) {
          // The pod made a default-assistant chat: it is not the chat that
          // was asked for, so it is removed (best effort) and never opened.
          logger("Workspace").error("created chat does not run as its agent");
          void api.deleteChat(chat.id).catch(() => {});
          giveComposerBack(t("chatAgentStartUnavailable"));
          return;
        }
        setPendingByChat((m) => ({ ...m, [chat.id]: trimmed }));
        setNav({ chatId: chat.id }, true);
        if (opts.visibility === "team") notifyFirstTeamChat();
      } catch (err) {
        logger("Workspace").error("inline new-chat create failed", err);
        giveComposerBack(t("chatStartFailed"));
      }
    },
    // setCreateError is a state setter (stable); it is listed only because
    // it now arrives as an argument.
    [setNav, setCreateError, giveBackToComposer],
  );

  const handleEmptyComposerSubmit = useCallback(
    async (text: string, opts: ComposerSubmitOptions) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (!ready) {
        const decision = decideAuthGate({
          ready,
          authSettling,
          hasStoredUser: !!auth.user,
        });
        if (decision === "authenticate" && framedByAnotherSite()) {
          // The sign-in tab opens with the same text: sending it from here
          // as well, once signed in, could start the chat twice.
          giveBackToComposer(trimmed, opts);
          signUp();
          return;
        }
        stashPendingFirstMessage({ text: trimmed, options: opts });
        switch (decision) {
          case "wait":
            break;
          case "recover":
            void recoverSession();
            break;
          case "authenticate":
            signUp();
            break;
        }
        return;
      }
      if (sendBlocked) {
        navigate("/billing");
        return;
      }
      await createChatInline(trimmed, opts);
    },
    [
      ready,
      authSettling,
      auth.user,
      recoverSession,
      createChatInline,
      giveBackToComposer,
      signUp,
      sendBlocked,
      navigate,
    ],
  );

  useEffect(() => {
    if (!ready) return;
    const pending = takePendingFirstMessage();
    if (!pending) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void createChatInline(pending.text, pending.options);
  }, [ready, createChatInline]);

  if (startingMessage !== null && activeChatId !== null) {
    setStartingMessage(null);
  }

  const activePendingMessage =
    activeChatId !== null ? (pendingByChat[activeChatId] ?? null) : null;
  const clearPendingFor = useCallback((chatId: string) => {
    setPendingByChat((m) => {
      if (!(chatId in m)) return m;
      const next = { ...m };
      delete next[chatId];
      return next;
    });
  }, []);

  return {
    emptyStateKey,
    startingMessage,
    composerShakeSignal,
    handleNewChat,
    handleEmptyComposerSubmit,
    activePendingMessage,
    clearPendingFor,
  };
}
