import { createContext, useContext } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import type { AgentIdentity } from "@/lib/agentIdentity";
import { chatsListQuery } from "@/lib/backgroundPoll";
import { chatQuery } from "@/lib/chatAccess";
import { useChatAgentIdentity } from "@/lib/useAgentIdentity";
import type { Chat } from "@/types";

// A chat runs as one agent role for its whole life, or as the default
// assistant. The record names
// the role; a pod on an older image leaves the key out.
export function chatAgentName(
  chat: Pick<Chat, "agent"> | undefined,
): string | null {
  return chat?.agent || null;
}

// Whether a create that asked for `agent` got a chat that does not run as
// it. A pod on an image from before chats could run as an agent ignores the
// key and answers 201 with a default-assistant chat, which must not be opened
// as the agent's. A 202 (`warming_up`) is not the pod's record but the
// dispatcher's promise to create the chat, and never names the agent; it
// needs no check, because the pod that keeps the promise starts fresh, on
// the current image.
export function createdWithoutAgent(
  chat: Pick<Chat, "agent" | "state">,
  agent: string | null,
): boolean {
  return (
    agent !== null &&
    chat.state !== "warming_up" &&
    chatAgentName(chat) !== agent
  );
}

// The agent the open chat runs as, for the thread below the pane (its
// messages' avatar, its empty state); null for the default assistant.
export const ChatAgentContext = createContext<AgentIdentity | null>(null);

export function useCurrentChatAgent(): AgentIdentity | null {
  return useContext(ChatAgentContext);
}

// The identity of the agent chat `chatId` runs as. The chat's own record
// answers first, then the listed one, as useChatActor reads them. A role
// whose file is gone keeps its name on the fallback avatar.
export function useChatAgent(chatId: string): AgentIdentity | null {
  const queryClient = useQueryClient();
  const { data: chat } = useQuery(chatQuery(chatId));
  const { data: listedChats } = useQuery({
    ...chatsListQuery(queryClient),
    enabled: false,
  });
  const listed = listedChats?.find((c) => c.id === chatId);
  return useChatAgentIdentity(chatAgentName(chat) ?? chatAgentName(listed));
}
