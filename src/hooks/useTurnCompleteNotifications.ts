import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { subscribeTurnComplete } from "@/lib/chatSessionPool";
import { maybeNotifyTurnComplete } from "@/lib/turnNotifications";
import type { Chat } from "@/types";

export function useTurnCompleteNotifications(
  onOpenChat: (chatId: string) => void,
): void {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      subscribeTurnComplete((chatId, event) => {
        const chats = queryClient.getQueryData<Chat[]>(["chats"]);
        maybeNotifyTurnComplete({
          chatId,
          event,
          chatName: chats?.find((c) => c.id === chatId)?.name ?? null,
          onOpenChat,
        });
      }),
    [queryClient, onOpenChat],
  );
}
