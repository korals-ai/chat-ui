import { t } from "@/i18n";
import { api } from "@/lib/api";
import type { Chat } from "@/types";

export function canActOnChat(chat: Pick<Chat, "can_act">): boolean {
  return chat.can_act !== false;
}

export function ownerOnlySendReason(ownerName: string | null): string {
  return ownerName
    ? t("chatOwnerOnlySendNamed", { name: ownerName })
    : t("chatOwnerOnlySendReason");
}

export function ownerOnlyAnswerReason(ownerName: string | null): string {
  return ownerName
    ? t("chatOwnerOnlyAnswerNamed", { name: ownerName })
    : t("chatOwnerOnlyAnswer");
}

export function chatQuery(chatId: string) {
  return {
    queryKey: ["chat", chatId],
    queryFn: () => api.getChat(chatId),
    staleTime: 5 * 60 * 1000,
  };
}
