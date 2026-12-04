import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronRight,
  Folder,
  Clock,
  Loader2,
  Lock,
  Pencil,
  Pin,
  PinOff,
  Trash2,
} from "lucide-react";

import { api, ChatWriteRefusedError, WorkspaceWarmingError } from "@/lib/api";
import { chatsListQuery, listPollInterval } from "@/lib/backgroundPoll";
import { canActOnChat } from "@/lib/chatAccess";
import {
  groupScheduleRuns,
  type ScheduleRunGroup,
} from "@/lib/scheduleRunGroups";
import { hasUnseenRun, markRunSeen } from "@/lib/scheduleRunsSeen";
import { useSchedules } from "@/lib/schedules";
import { useConnectedChats } from "@/hooks/useConnectedChats";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";
import { t } from "@/i18n";
import { WorkspaceStarting } from "@/components/WorkspaceStarting";
import { useWarmingStalled, warmingCause } from "@/lib/workspaceStart";
import type { Chat } from "@/types";

import { splitChatName } from "./chatName";
import { SIDEBAR_LABEL_CLASS } from "./ChatListActions";

// ChatGPT-style grouping: pinned first, then chats touched in the last
// seven days, then the rest (by `modified_at`, seconds). Folders are one
// level deep (splitChatName); a folder stays whole, under Recent when any
// chat in it is recent. The recent group carries no label: it sits right
// under the Chats heading.
const RECENT_WINDOW_S = 7 * 24 * 60 * 60;

interface Props {
  activeChatId: string | null;
  onSelectChat: (id: string | null) => void;
  onRenameChat?: (chat: Chat) => void;
  enabled?: boolean;
  // The list has two parts the sidebar places apart: the schedules' run
  // groups sit under the Scheduled entry, every other chat under Chats.
  section: "chats" | "schedule-runs";
}

export default function ChatListPane({
  activeChatId,
  onSelectChat,
  onRenameChat,
  enabled = true,
  section,
}: Props) {
  const queryClient = useQueryClient();

  const {
    data: chats = [],
    dataUpdatedAt,
    isLoading,
    failureReason,
  } = useQuery({
    ...chatsListQuery(queryClient),
    refetchInterval: listPollInterval,
    enabled,
  });

  const { data: scheduleList } = useSchedules();

  const isWarming = failureReason instanceof WorkspaceWarmingError;
  const warmingStalled = useWarmingStalled(isWarming);

  const activeChatIdRef = useRef(activeChatId);
  useEffect(() => {
    activeChatIdRef.current = activeChatId;
  }, [activeChatId]);

  const refetchAfterRefusal = useCallback(
    (id: string) => {
      void queryClient.invalidateQueries({ queryKey: ["chats"] });
      void queryClient.invalidateQueries({ queryKey: ["chat", id] });
    },
    [queryClient],
  );

  const deleteChat = useMutation({
    mutationFn: api.deleteChat,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["chats"] }),
    onError: (error, id) => {
      if (error instanceof ChatWriteRefusedError) {
        alert(t("shellDeleteChatRefused", { reason: error.message }));
        refetchAfterRefusal(id);
        return;
      }
      alert(t("shellDeleteChatFailed"));
    },
  });

  const setPinned = useMutation({
    mutationFn: ({ id, pinned }: { id: string; pinned: boolean }) =>
      api.updateChat(id, { pinned }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["chats"] }),
    onError: (error, { id }) => {
      if (error instanceof ChatWriteRefusedError) {
        alert(t("shellPinRefused", { reason: error.message }));
        refetchAfterRefusal(id);
        return;
      }
      alert(t("shellPinFailed"));
    },
  });

  const handleTogglePin = useCallback(
    (chat: Chat) => {
      setPinned.mutate({ id: chat.id, pinned: !chat.pinned });
    },
    [setPinned],
  );

  const handleDeleteChat = useCallback(
    (id: string) => {
      const chat = chats.find((c) => c.id === id);
      const label = chatLabel(chat) || id.slice(0, 8);
      if (!confirm(t("shellDeleteChatConfirm", { name: label }))) return;
      deleteChat.mutate(id, {
        onSuccess: () => {
          if (activeChatIdRef.current === id) onSelectChat(null);
        },
      });
    },
    [chats, deleteChat, onSelectChat],
  );

  // A pinned chat is a single row, out of its folder.
  const pinnedItems = useMemo(
    () =>
      chats
        .filter((c) => c.pinned)
        .map((chat): ListItem => ({ kind: "chat", chat })),
    [chats],
  );
  const { scheduleGroups, recentItems, olderItems } = useMemo(() => {
    const cutoff = dataUpdatedAt / 1000 - RECENT_WINDOW_S;
    const { groups, rest } = groupScheduleRuns(
      chats.filter((c) => !c.pinned),
      scheduleList?.schedules ?? [],
    );
    const items = listItems(rest);
    const isRecent = (item: ListItem) =>
      itemChats(item).some((c) => c.modified_at >= cutoff);
    return {
      scheduleGroups: groups,
      recentItems: items.filter(isRecent),
      olderItems: items.filter((item) => !isRecent(item)),
    };
  }, [chats, dataUpdatedAt, scheduleList]);
  const connectedIds = useConnectedChats();
  const rowProps: RowProps = {
    activeChatId,
    onSelectChat,
    onDeleteChat: handleDeleteChat,
    onRenameChat,
    onTogglePin: handleTogglePin,
    connectedIds,
  };

  if (section === "schedule-runs") {
    if (scheduleGroups.length === 0) return null;
    return (
      <ul
        data-testid="sidebar-schedule-runs"
        className="max-h-44 space-y-px overflow-y-auto"
      >
        {scheduleGroups.map((group) => (
          <ScheduleRow
            key={group.schedule.id}
            group={group}
            rowProps={rowProps}
          />
        ))}
      </ul>
    );
  }

  if (chats.length === 0) {
    if (isWarming && enabled)
      return (
        <WorkspaceStarting
          variant="panel"
          stalled={warmingStalled}
          cause={warmingCause(failureReason)}
        />
      );
    if (isLoading && enabled) {
      return (
        <div
          className="flex flex-col items-center justify-center gap-2 px-4 py-4"
          role="status"
          aria-label={t("shellLoadingChats")}
        >
          <Loader2 className="h-4 w-4 animate-spin text-[var(--color-text-dim)]" />
        </div>
      );
    }
    return null;
  }

  const groups = [
    { id: "pinned", label: t("pinned"), items: pinnedItems },
    { id: "recent", label: null, items: recentItems },
    { id: "older", label: t("older"), items: olderItems },
  ];

  return (
    <div className="pb-2">
      {}
      {isWarming && (
        <WorkspaceStarting
          variant="banner"
          stalled={warmingStalled}
          cause={warmingCause(failureReason)}
        />
      )}
      {groups
        .filter(({ items }) => items.length > 0)
        .map(({ id, label, items }, index) => (
          <div key={id}>
            {label !== null && !(id === "older" && index === 0) && (
              <GroupLabel first={index === 0}>{label}</GroupLabel>
            )}
            <ul className="space-y-px px-2 pb-1">
              {items.map((item) =>
                item.kind === "chat" ? (
                  <ChatRow key={item.chat.id} chat={item.chat} {...rowProps} />
                ) : (
                  <FolderRow
                    key={`f:${item.name}`}
                    name={item.name}
                    chats={item.chats}
                    rowProps={rowProps}
                  />
                ),
              )}
            </ul>
          </div>
        ))}
    </div>
  );
}

type ListItem =
  | { kind: "chat"; chat: Chat }
  | { kind: "folder"; name: string; chats: Chat[] };

function itemChats(item: ListItem): Chat[] {
  return item.kind === "chat" ? [item.chat] : item.chats;
}

// Chats without a folder stay single rows; chats sharing a folder gather
// under one folder row, where the folder first appears.
function listItems(chats: Chat[]): ListItem[] {
  const items: ListItem[] = [];
  const folders = new Map<string, Chat[]>();
  for (const chat of chats) {
    const { folder } = splitChatName(chat.name || "");
    if (!folder) {
      items.push({ kind: "chat", chat });
      continue;
    }
    const list = folders.get(folder);
    if (list) list.push(chat);
    else {
      const chats = [chat];
      folders.set(folder, chats);
      items.push({ kind: "folder", name: folder, chats });
    }
  }
  return items;
}

interface RowProps {
  activeChatId: string | null;
  onSelectChat: (id: string | null) => void;
  onDeleteChat: (id: string) => void;
  onRenameChat?: (chat: Chat) => void;
  onTogglePin: (chat: Chat) => void;
  connectedIds: Set<string>;
}

function FolderRow({
  name,
  chats,
  rowProps,
}: {
  name: string;
  chats: Chat[];
  rowProps: RowProps;
}) {
  const [open, setOpen] = useState(true);
  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-9 w-full items-center gap-2 rounded-lg ps-2.5 pe-2 text-[13px] text-[var(--color-text-dim)] transition-colors hover:bg-[var(--color-soft)] hover:text-[var(--color-text)] pointer-coarse:min-h-[44px]"
      >
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <ChevronRight className="ui-flip-rtl h-3.5 w-3.5 shrink-0" />
        )}
        <Folder className="h-3.5 w-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate text-start font-medium">
          <bdi dir="auto">{name}</bdi>
        </span>
        <span className="text-caption tabular-nums">{chats.length}</span>
      </button>
      {open && (
        <ul className="space-y-px ps-4">
          {chats.map((chat) => (
            <ChatRow key={chat.id} chat={chat} {...rowProps} />
          ))}
        </ul>
      )}
    </li>
  );
}

// One entry per schedule: it opens the newest run; the chevron lists the
// older runs. A dot marks a run the member has not opened yet.
function ScheduleRow({
  group,
  rowProps,
}: {
  group: ScheduleRunGroup;
  rowProps: RowProps;
}) {
  const [open, setOpen] = useState(false);
  const { schedule, newest, older } = group;
  const { activeChatId, onSelectChat } = rowProps;
  const isActive =
    newest.id === activeChatId || older.some((r) => r.id === activeChatId);
  const unseen = !isActive && hasUnseenRun(schedule.id, newest.id);
  useEffect(() => {
    if (isActive) markRunSeen(schedule.id, newest.id);
  }, [isActive, schedule.id, newest.id]);
  return (
    <li>
      <div
        className={cn(
          "group flex min-h-9 items-center gap-1.5 rounded-lg ps-1 pe-2 text-[13px] text-[var(--color-text)] transition-colors hover:bg-[var(--color-soft)] pointer-coarse:min-h-[44px]",
          isActive && "bg-[var(--color-soft)]",
        )}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={t(
            open ? "shellHideEarlierRuns" : "shellShowEarlierRuns",
            {
              name: schedule.name,
            },
          )}
          disabled={older.length === 0}
          className="flex h-6 w-5 shrink-0 items-center justify-center text-[var(--color-text-dim)] disabled:opacity-0"
        >
          {open ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="ui-flip-rtl h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => onSelectChat(newest.id)}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-start"
        >
          <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-dim)]" />
          <span
            className={cn("min-w-0 flex-1 truncate", isActive && "font-medium")}
          >
            <bdi dir="auto">{schedule.name}</bdi>
          </span>
          {unseen && (
            <span
              role="img"
              aria-label={t("shellNewRun")}
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]"
            />
          )}
        </button>
        <span className="text-caption text-[var(--color-text-dim)]">
          {older.length + 1}
        </span>
      </div>
      {open && (
        <ul className="space-y-px ps-4">
          {older.map((chat) => (
            <ChatRow key={chat.id} chat={chat} {...rowProps} />
          ))}
        </ul>
      )}
    </li>
  );
}

function ChatRow({
  chat,
  activeChatId,
  onSelectChat,
  onDeleteChat,
  onRenameChat,
  onTogglePin,
  connectedIds,
}: { chat: Chat } & RowProps) {
  const isActive = activeChatId === chat.id;
  // Row actions appear on hover, on keyboard focus, and on the open chat (a
  // touch screen has no hover: tapping a chat opens it and shows its actions).
  // They overlay the title's end, so a hidden action takes no title width.
  const reveal = isActive
    ? "opacity-100"
    : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100";
  const rowRef = useRef<HTMLLIElement | null>(null);
  const wasActiveChat = useRef(false);
  useEffect(() => {
    const el = rowRef.current;
    if (el && isActive && !wasActiveChat.current) {
      el.classList.remove("ui-shake");
      void el.offsetWidth;
      el.classList.add("ui-shake");
      el.scrollIntoView?.({ block: "nearest" });
    }
    wasActiveChat.current = isActive;
  }, [isActive]);

  const label = chatLabel(chat);
  const isConnected = connectedIds.has(chat.id);
  const canAct = canActOnChat(chat);
  // Title only, no row icon (ChatGPT / Claude / Gemini); <bdi> keeps a title
  // in the other script readable while the row keeps the page's direction.
  const title = (
    <button
      type="button"
      onClick={() => onSelectChat(chat.id)}
      className={cn(
        // The title's hit area covers the whole row, so a click anywhere on it
        // opens the chat; the row's own controls sit above it.
        "min-w-0 flex-1 cursor-pointer truncate text-start after:absolute after:inset-0 after:rounded-lg",
        isActive && "font-medium",
      )}
    >
      <bdi dir="auto">{label}</bdi>
    </button>
  );
  const actionClass =
    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--color-text-dim)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)] pointer-coarse:size-[44px]";
  return (
    <li
      ref={rowRef}
      className={cn(
        "group relative flex min-h-9 cursor-pointer items-center gap-2 rounded-lg ps-2.5 pe-2 text-[13px] text-[var(--color-text)] transition-colors duration-150 pointer-coarse:min-h-[44px]",
        "hover:bg-[var(--color-soft)]",
        isActive && "bg-[var(--color-soft)]",
      )}
    >
      {isConnected && (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-positive)]"
          title={t("shellConnected")}
        />
      )}
      {chat.visibility === "private" && (
        <span
          role="img"
          aria-label={t("shellPrivateChat")}
          title={t("shellPrivateChatHint")}
          className="relative z-[1] flex shrink-0 items-center text-[var(--color-text-dim)] opacity-70"
        >
          <Lock className="h-3 w-3" />
        </span>
      )}
      {chat.recap ? (
        <Tooltip>
          <TooltipTrigger asChild>{title}</TooltipTrigger>
          <TooltipContent
            dir="auto"
            side="right"
            className="max-w-64 text-wrap"
          >
            {chat.recap}
          </TooltipContent>
        </Tooltip>
      ) : (
        title
      )}
      {canAct && (
        <div
          data-testid="chat-row-actions"
          className={cn(
            "absolute inset-y-0 end-1 z-[1] flex items-center gap-px rounded-e-lg ps-6 transition-opacity duration-150",
            "bg-[linear-gradient(to_right,transparent,var(--color-soft)_1.25rem)]",
            reveal,
          )}
        >
          <button
            className={actionClass}
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(chat);
            }}
            aria-label={t(chat.pinned ? "shellUnpinChat" : "shellPinChat")}
            title={t(chat.pinned ? "shellUnpin" : "shellPin")}
          >
            {chat.pinned ? (
              <PinOff className="h-3.5 w-3.5" />
            ) : (
              <Pin className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            className={actionClass}
            onClick={(e) => {
              e.stopPropagation();
              onRenameChat?.(chat);
            }}
            aria-label={t("shellRenameChat")}
            title={t("shellRenameChat")}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            className={cn(
              actionClass,
              "hover:bg-[var(--color-negative)]/10 hover:text-[var(--color-negative)]",
            )}
            onClick={(e) => {
              e.stopPropagation();
              onDeleteChat(chat.id);
            }}
            aria-label={t("shellDeleteChat")}
            title={t("shellDeleteChat")}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </li>
  );
}

function chatLabel(chat: Chat | undefined): string {
  if (!chat) return "";
  return chat.name ? splitChatName(chat.name).title : t("newChat");
}

function GroupLabel({ children, first }: { children: string; first: boolean }) {
  return (
    <div
      className={cn(
        SIDEBAR_LABEL_CLASS,
        "px-[18px] text-caption opacity-80",
        first ? "pt-0" : "pt-3",
      )}
    >
      {children}
    </div>
  );
}
