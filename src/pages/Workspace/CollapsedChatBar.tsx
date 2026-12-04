import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronUp, MessageSquare } from "lucide-react";

import { t } from "@/i18n";
import { chatsListQuery } from "@/lib/backgroundPoll";

import { splitChatName } from "./chatName";

// A hidden chat, as a slim bar under the viewer: the chat's title and a
// composer-shaped prompt. Any click brings the chat back.
export function CollapsedChatBar({
  chatId,
  fallbackTitle,
  onExpand,
}: {
  chatId: string | null;
  fallbackTitle: string;
  onExpand: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: chats } = useQuery({ ...chatsListQuery(queryClient) });
  const name = chatId ? (chats?.find((c) => c.id === chatId)?.name ?? "") : "";
  const title = splitChatName(name).title || fallbackTitle;
  return (
    <div
      dir="ltr"
      className="shrink-0 bg-[var(--color-background)] px-3 pt-1 pb-3"
    >
      <button
        type="button"
        data-testid="chat-bar"
        onClick={onExpand}
        aria-label={t("showChat")}
        className="group mx-auto flex h-10 w-full max-w-[55.44rem] items-center gap-3 rounded-full bg-[var(--color-surface)] ps-4 pe-1.5 text-[13px] transition-colors hover:bg-[var(--color-surface-2)]"
      >
        <MessageSquare
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-[var(--color-text-dim)]"
        />
        <span
          dir="auto"
          className="max-w-[40%] shrink-0 truncate font-medium text-[var(--color-text)]"
        >
          {title}
        </span>
        <span className="min-w-0 flex-1 truncate text-start text-[var(--color-text-dim)]">
          <bdi>{t("composerPlaceholder")}</bdi>
        </span>
        <span
          aria-hidden="true"
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-[var(--color-text-dim)] group-hover:text-[var(--color-text)]"
        >
          <ChevronUp className="h-4 w-4" />
        </span>
      </button>
    </div>
  );
}
