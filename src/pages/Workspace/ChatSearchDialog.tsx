import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, MessageSquarePlus } from "lucide-react";

import { api } from "@/lib/api";
import { chatsListQuery } from "@/lib/backgroundPoll";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/Dialog";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Chat, ChatContentHit } from "@/types";

import { splitChatName } from "./chatName";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
}

interface Group {
  label: string;
  chats: Chat[];
}

const SECOND = 1;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function groupChats(chats: Chat[]): Group[] {
  const now = Math.floor(Date.now() / 1000);
  const groups: Group[] = [
    { label: t("shellSearchToday"), chats: [] },
    { label: t("shellSearchYesterday"), chats: [] },
    { label: t("shellSearchPrevious7Days"), chats: [] },
    { label: t("shellSearchPrevious30Days"), chats: [] },
    { label: t("older"), chats: [] },
  ];
  for (const c of chats) {
    const ts = c.modified_at || c.created_at || 0;
    const age = now - ts;
    if (age < DAY) groups[0]!.chats.push(c);
    else if (age < 2 * DAY) groups[1]!.chats.push(c);
    else if (age < 7 * DAY) groups[2]!.chats.push(c);
    else if (age < 30 * DAY) groups[3]!.chats.push(c);
    else groups[4]!.chats.push(c);
  }
  return groups
    .map((g) => ({
      ...g,
      chats: [...g.chats].sort(
        (a, b) =>
          (b.modified_at || b.created_at || 0) -
          (a.modified_at || a.created_at || 0),
      ),
    }))
    .filter((g) => g.chats.length > 0);
}

function chatLabel(chat: Chat): string {
  return chat.name ? splitChatName(chat.name).title : t("newChat");
}

export default function ChatSearchDialog({
  open,
  onOpenChange,
  onSelectChat,
  onNewChat,
}: Props) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  const { data: chats = [] } = useQuery({
    ...chatsListQuery(useQueryClient()),
    enabled: open,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter((c) => (c.name || "").toLowerCase().includes(q));
  }, [chats, query]);

  const groups = useMemo(() => groupChats(filtered), [filtered]);

  const debouncedQuery = useDebounced(query.trim(), 250);
  const contentEnabled = open && debouncedQuery.length >= 2;
  const { data: contentHits = [] } = useQuery({
    queryKey: ["chat-content-search", debouncedQuery],
    queryFn: () => api.searchChatContent(debouncedQuery),
    enabled: contentEnabled,
  });

  const chatsById = useMemo(
    () => new Map(chats.map((c) => [c.id, c])),
    [chats],
  );
  const nameMatchedIds = useMemo(
    () => new Set(filtered.map((c) => c.id)),
    [filtered],
  );
  const contentRows = useMemo(
    () =>
      contentHits
        .map((hit) => ({ hit, chat: chatsById.get(hit.chat_id) }))
        .filter(
          (r): r is { hit: ChatContentHit; chat: Chat } =>
            !!r.chat && !nameMatchedIds.has(r.hit.chat_id),
        ),
    [contentHits, chatsById, nameMatchedIds],
  );

  const flatRows = useMemo(() => {
    const rows: (
      | { kind: "new" }
      | { kind: "chat"; chat: Chat }
      | { kind: "content"; chat: Chat }
    )[] = [{ kind: "new" }];
    for (const g of groups) {
      for (const c of g.chats) rows.push({ kind: "chat", chat: c });
    }
    for (const r of contentRows) rows.push({ kind: "content", chat: r.chat });
    return rows;
  }, [groups, contentRows]);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setQuery("");
      setActiveIdx(0);
    }
  }

  if (activeIdx > flatRows.length - 1) {
    setActiveIdx(flatRows.length - 1);
  } else if (activeIdx < 0) {
    setActiveIdx(0);
  }

  const commit = (idx: number) => {
    const row = flatRows[idx];
    if (!row) return;
    if (row.kind === "new") {
      onNewChat();
    } else {
      onSelectChat(row.chat.id);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="top-[15%] max-w-xl translate-y-0 gap-0 p-0"
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIdx((i) => Math.min(flatRows.length - 1, i + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIdx((i) => Math.max(0, i - 1));
          } else if (e.key === "Enter") {
            e.preventDefault();
            commit(activeIdx);
          }
        }}
      >
        <DialogTitle className="sr-only">{t("searchChats")}</DialogTitle>
        <DialogDescription className="sr-only">
          {t("shellSearchHelp")}
        </DialogDescription>

        {}
        <div className="border-b border-[var(--color-border)] px-4 py-3">
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder={t("shellSearchPlaceholder")}
            autoFocus
            className="h-7 w-full bg-transparent text-base text-[var(--color-text)] placeholder:text-[var(--color-text-dim)] outline-none"
            aria-label={t("searchChats")}
          />
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {}
          <Row
            icon={<MessageSquarePlus className="h-4 w-4" />}
            label={t("newChat")}
            active={activeIdx === 0}
            onMouseEnter={() => setActiveIdx(0)}
            onClick={() => commit(0)}
          />

          {groups.length === 0 && contentRows.length === 0 && query.trim() && (
            <div className="px-3 py-6 text-center text-sm text-[var(--color-text-dim)]">
              {t("shellSearchNoMatch", { query })}
            </div>
          )}

          {groups.map((g) => {
            const offset = flatRows.findIndex(
              (r) => r.kind === "chat" && r.chat.id === g.chats[0]!.id,
            );
            return (
              <div key={g.label} className="mt-2">
                <div className="px-3 pb-1 text-caption font-medium text-[var(--color-text-dim)]">
                  {g.label}
                </div>
                {g.chats.map((c, i) => {
                  const idx = offset + i;
                  return (
                    <Row
                      key={c.id}
                      icon={<MessageCircle className="h-4 w-4" />}
                      label={chatLabel(c)}
                      active={activeIdx === idx}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => commit(idx)}
                    />
                  );
                })}
              </div>
            );
          })}

          {contentRows.length > 0 &&
            (() => {
              const contentOffset = flatRows.findIndex(
                (r) => r.kind === "content",
              );
              return (
                <div className="mt-2">
                  <div className="px-3 pb-1 text-caption font-medium text-[var(--color-text-dim)]">
                    {t("shellSearchInMessages")}
                  </div>
                  {contentRows.map((r, i) => {
                    const idx = contentOffset + i;
                    return (
                      <Row
                        key={r.chat.id}
                        icon={<MessageCircle className="h-4 w-4" />}
                        label={chatLabel(r.chat)}
                        subtitle={r.hit.snippet}
                        active={activeIdx === idx}
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={() => commit(idx)}
                      />
                    );
                  })}
                </div>
              );
            })()}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function Row({
  icon,
  label,
  subtitle,
  active,
  onMouseEnter,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  subtitle?: string;
  active?: boolean;
  onMouseEnter?: () => void;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onMouseEnter={onMouseEnter}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-md px-3 py-2 text-start text-sm transition-colors",
        active
          ? "bg-[var(--color-surface-2)] text-[var(--color-text)]"
          : "text-[var(--color-text)] hover:bg-[var(--color-surface-2)]",
      )}
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center text-[var(--color-text-dim)]">
        {icon}
      </span>
      <span className="flex min-w-0 flex-col">
        <span dir="auto" className="truncate">
          {label}
        </span>
        {subtitle && (
          <span
            dir="auto"
            className="truncate text-xs text-[var(--color-text-dim)]"
          >
            {subtitle}
          </span>
        )}
      </span>
    </button>
  );
}
