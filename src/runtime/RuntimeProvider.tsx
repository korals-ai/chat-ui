import {
  AssistantRuntimeProvider,
  AuiConfig,
  Suggestions,
  Tools,
  type AppendMessage,
  type RespondToToolApprovalOptions,
  type ThreadMessageLike,
  useExternalStoreRuntime,
} from "@assistant-ui/react";
import { lazy, Suspense, useMemo, type ReactNode } from "react";

import { chatToolkit } from "@/components/assistant-ui/toolkit";
import type { UseAgentSession } from "@/hooks/useAgentSession";
import { useCurrentChatAgent } from "@/hooks/useChatAgent";
import { agentStarterSuggestions } from "@/lib/teamStarters";
import { groupTimeline } from "@/runtime/groupTimeline";
import { permissionDecisionFromApproval } from "@/runtime/toolApproval";

// Module-scope on purpose: the external store drops its converted-message
// cache whenever convertMessage is a new function, so an inline arrow would
// reconvert every message on every streamed event.
const passMessageThrough = (m: ThreadMessageLike) => m;

const ChatDevTools =
  import.meta.env.MODE === "development"
    ? lazy(() => import("@/devtools/ChatDevTools"))
    : null;

interface Props {
  session: UseAgentSession;
  canAct: boolean;
  /**
   * True until the chat has a socket to hold a send for: before then
   * `session.sendMessage` has nowhere to put the text, so the composer keeps
   * it and Send waits (assistant-ui's send gate; typing and attaching stay on).
   */
  isSendDisabled: boolean;
  children: ReactNode;
}

export function RuntimeProvider({
  session,
  canAct,
  isSendDisabled,
  children,
}: Props) {
  const messages = useMemo(
    () => groupTimeline(session.timeline, session.pendingPermission),
    [session.timeline, session.pendingPermission],
  );

  const isRunning =
    session.status === "thinking" ||
    session.status === "tool_running" ||
    session.status === "compacting";

  const onNew = async (message: AppendMessage) => {
    if (!canAct) return;
    const text = message.content
      .map((part) => (part.type === "text" ? part.text : ""))
      .join("");
    if (!text) return;
    session.sendMessage(text);
  };

  const onCancel = async () => {
    if (!canAct) return;
    session.interrupt();
  };

  const onRespondToToolApproval = async (
    response: RespondToToolApprovalOptions,
  ) => {
    const request = session.pendingPermission;
    if (!canAct || !request || request.request_id !== response.approvalId) {
      return;
    }
    session.respondToPermission(
      permissionDecisionFromApproval(request, response),
    );
  };

  const runtime = useExternalStoreRuntime({
    messages,
    isRunning,
    isSendDisabled,
    convertMessage: passMessageThrough,
    onNew,
    onCancel,
    onRespondToToolApproval,
    hasEarlier: session.historyPaging?.hasMore ?? false,
    onLoadEarlier: session.loadOlderHistory,
  });

  // The starters of the agent the chat runs as are the thread's suggestions
  // while it has no message: one client per agent, not per render, and none
  // for a chat with the default assistant.
  const agent = useCurrentChatAgent();
  const suggestions = useMemo(
    () =>
      agent && agent.starters.length > 0
        ? { suggestions: Suggestions(agentStarterSuggestions(agent.starters)) }
        : null,
    [agent],
  );
  const config = AuiConfig({
    tools: Tools({ toolkit: chatToolkit }),
    ...suggestions,
  });

  return (
    <AssistantRuntimeProvider runtime={runtime} config={config}>
      {ChatDevTools && (
        <Suspense fallback={null}>
          <ChatDevTools />
        </Suspense>
      )}
      {children}
    </AssistantRuntimeProvider>
  );
}
