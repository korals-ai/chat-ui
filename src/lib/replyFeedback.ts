import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";

import { api, type ReplyFeedback } from "@/lib/api";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

interface ThreadMessageLite {
  id: string;
  role: string;
  metadata?: { custom?: Record<string, unknown> };
}

/** The id a reply's rating is stored under: the server's entry id of the
 * prompt it answered (the nearest user message before it), which the live
 * stream, the history replay and the transcript share. Null when there is
 * none or the prompt carries no entry id. */
export function promptIdBefore(
  messages: readonly ThreadMessageLite[],
  replyId: string,
): string | null {
  const at = messages.findIndex((m) => m.id === replyId);
  for (let i = at - 1; i >= 0; i--) {
    const m = messages[i];
    if (m === undefined || m.role !== "user") continue;
    const entryId = m.metadata?.custom?.entryId;
    return typeof entryId === "string" && UUID_V4.test(entryId)
      ? entryId
      : null;
  }
  return null;
}

const feedbackKey = (chatId: string) => ["chat-feedback", chatId] as const;

export function useChatFeedback(
  chatId: string | null,
): UseQueryResult<ReplyFeedback[]> {
  return useQuery({
    queryKey: feedbackKey(chatId ?? ""),
    queryFn: async () => (await api.getChatFeedback(chatId ?? "")).feedback,
    enabled: chatId !== null,
    staleTime: Infinity,
  });
}

export function useRateReply(chatId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      messageId: string;
      rating: number;
      reason?: string;
    }) =>
      api.rateReply(chatId, body.messageId, {
        rating: body.rating,
        ...(body.reason !== undefined ? { reason: body.reason } : {}),
      }),
    onSuccess: (saved) =>
      queryClient.setQueryData<ReplyFeedback[]>(
        feedbackKey(chatId),
        (all = []) => [
          ...all.filter((f) => f.message_id !== saved.message_id),
          saved,
        ],
      ),
  });
}
