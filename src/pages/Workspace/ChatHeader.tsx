import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckIcon, LockIcon, Share2Icon, UsersIcon } from "lucide-react";

import { AgentAvatar } from "@/components/agent/AgentAvatar";
import { t, uiDir } from "@/i18n";
import type { AgentIdentity } from "@/lib/agentIdentity";
import { chatsListQuery } from "@/lib/backgroundPoll";
import type { TimelineItem } from "@/lib/chatSessionPool";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";
import { product } from "@/lib/runtimeConfig";
import {
  conversationText,
  shareConversation,
  timelineTranscript,
} from "@/lib/shareConversation";

import type { Visibility } from "@/types";

import { splitChatName } from "./chatName";
import { LayoutButton } from "./LayoutControls";
import { ScheduleChatButton } from "./ScheduleChatDialog";

// The one header row of an open chat: the shell's start (menu or mark), the
// chat's title, the agent it runs as, its actions, then the shell's end
// (account). The row starts on the sidebar's side (uiDir); the title reads
// in its own direction.
export function ChatHeader({
  chatId,
  agent,
  timeline,
  historyComplete,
  start,
  actions,
  end,
}: {
  chatId: string;
  /** The agent the chat runs as; null: the default assistant. */
  agent: AgentIdentity | null;
  timeline: readonly TimelineItem[];
  /** False while older messages are still to page in. */
  historyComplete: boolean;
  start?: ReactNode;
  actions?: ReactNode;
  end?: ReactNode;
}) {
  const queryClient = useQueryClient();
  const { data: chats } = useQuery({ ...chatsListQuery(queryClient) });
  const chat = chats?.find((c) => c.id === chatId);
  // A chat not yet named (its first turn still running) reads "New chat".
  const { title } = splitChatName(chat?.name || t("newChat"));
  return (
    <header
      data-testid="chat-header"
      dir={uiDir()}
      className="flex h-12 shrink-0 items-center gap-2 bg-[var(--color-background)] px-3"
    >
      {start}
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <h1 className="min-w-0 truncate text-[13px] font-medium text-[var(--color-text)]">
          <bdi>{title}</bdi>
        </h1>
        {agent && <AgentChip agent={agent} />}
        {chat?.visibility && <VisibilityChip visibility={chat.visibility} />}
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {actions}
        <ScheduleChatButton
          chatName={title}
          visibility={chat?.visibility}
          timeline={timeline}
          historyComplete={historyComplete}
        />
        <ShareConversationButton timeline={timeline} />
      </div>
      {end && <div className="flex shrink-0 items-center gap-1">{end}</div>}
    </header>
  );
}

// The agent the open chat runs as: its avatar and name, beside the title on
// every width. It takes at most half the title's room: a long name
// truncates there, and the title truncates in the rest.
function AgentChip({ agent }: { agent: AgentIdentity }) {
  return (
    <span
      data-testid="chat-agent-chip"
      data-agent-color={agent.color}
      className="inline-flex h-5 max-w-[50%] shrink-0 items-center gap-1 rounded-full bg-[var(--color-surface-2)] pe-2 text-caption text-[var(--color-text-dim)]"
    >
      <AgentAvatar
        agent={agent}
        size="sm"
        label={t("starterAgentLabel")}
        className="rounded-full"
      />
      <bdi dir="ltr" className="min-w-0 truncate">
        {agent.name}
      </bdi>
    </span>
  );
}

// Who can see the open chat, as a small icon chip (vercel/chatbot's
// visibility selector shows the same icon in its header).
function VisibilityChip({ visibility }: { visibility: Visibility }) {
  const label =
    visibility === "private" ? t("privateToMe") : t("visibleToTeam");
  const Icon = visibility === "private" ? LockIcon : UsersIcon;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="img"
          aria-label={label}
          data-testid="chat-visibility-chip"
          data-visibility={visibility}
          className="inline-flex h-5 shrink-0 items-center rounded-full bg-[var(--color-surface-2)] px-1.5 text-[var(--color-text-dim)]"
        >
          <Icon className="size-3" aria-hidden />
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

function ShareConversationButton({
  timeline,
}: {
  timeline: readonly TimelineItem[];
}) {
  const [copied, setCopied] = useState(false);
  const messages = timelineTranscript(timeline);
  if (messages.length === 0) return null;
  const onShare = async () => {
    const text = conversationText(messages, {
      user: t("you"),
      assistant: product().name,
    });
    if ((await shareConversation(text)) !== "copied") return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <LayoutButton
      label={copied ? t("conversationCopied") : t("shareConversation")}
      onClick={() => void onShare()}
    >
      {copied ? <CheckIcon /> : <Share2Icon />}
    </LayoutButton>
  );
}
