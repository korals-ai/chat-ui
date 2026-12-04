import { createContext, useContext, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useSharers } from "@/hooks/useSharers";
import { chatsListQuery } from "@/lib/backgroundPoll";
import { canActOnChat, chatQuery } from "@/lib/chatAccess";

export interface ChatActor {
  canAct: boolean;
  ownerName: string | null;
}

const UNKNOWN_CHAT_ACTOR: ChatActor = { canAct: true, ownerName: null };

export const ChatActorContext = createContext<ChatActor>(UNKNOWN_CHAT_ACTOR);

export function useCurrentChatActor(): ChatActor {
  return useContext(ChatActorContext);
}

export function useChatActor(chatId: string | null): ChatActor {
  const queryClient = useQueryClient();
  const { data: chat } = useQuery({
    ...chatQuery(chatId ?? ""),
    enabled: chatId !== null,
  });
  const { data: listedChats } = useQuery({
    ...chatsListQuery(queryClient),
    enabled: false,
  });
  const listed = listedChats?.find((c) => c.id === chatId);
  const canAct =
    chatId === null ||
    ((chat === undefined || canActOnChat(chat)) &&
      (listed === undefined || canActOnChat(listed)));
  const ownerId = canAct
    ? ""
    : chat?.owner_user_id || listed?.owner_user_id || "";
  const owners = useSharers(ownerId ? [ownerId] : undefined);
  const ownerName = owners[0]?.name ?? null;
  return useMemo(() => ({ canAct, ownerName }), [canAct, ownerName]);
}
