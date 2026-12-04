// History paging: older pages over GET /history, one page prefetched ahead.
import { api, HistoryCursorGoneError, type ChatHistoryPage } from "@/lib/api";
import type { ServerEvent } from "@/types/agentBridge";

import { markFrameHeld } from "./entryKeys";
import { eventContentHash, itemsFromBlocks, withTaskStatus } from "./reduce";
import { entries, setState } from "./store";
import type { PoolEntry, TimelineItem } from "./types";

export const HISTORY_PAGE_SIZE = 100;

export async function loadOlderHistory(chatId: string): Promise<void> {
  const entry = entries.get(chatId);
  if (!entry) return;
  const paging = entry.state.historyPaging;
  if (!paging || paging.loading || !paging.hasMore || !paging.cursor) return;
  const buffered = entry.historyPrefetch;
  if (buffered && buffered.cursor === paging.cursor) {
    entry.historyPrefetch = null;
    prependHistoryPage(entry, buffered.page);
    maybePrefetchOlderHistory(entry);
    return;
  }
  entry.historyPrefetch = null;
  setState(entry, (prev) => ({
    ...prev,
    historyPaging: { ...paging, loading: true },
  }));
  const inflight = entry.historyPrefetchInFlight;
  if (inflight && inflight.cursor === paging.cursor) {
    await inflight.done;
    const live = entries.get(chatId);
    if (live !== entry) return;
    const landed = live.historyPrefetch;
    if (landed && landed.cursor === paging.cursor) {
      live.historyPrefetch = null;
      prependHistoryPage(live, landed.page);
      maybePrefetchOlderHistory(live);
      return;
    }
  }
  try {
    const page = await api.getChatHistory(
      chatId,
      paging.cursor,
      HISTORY_PAGE_SIZE,
    );
    if (entries.get(chatId) !== entry) return;
    prependHistoryPage(entry, page);
    maybePrefetchOlderHistory(entry);
  } catch (err) {
    if (entries.get(chatId) !== entry) return;
    const terminal = err instanceof HistoryCursorGoneError;
    setState(entry, (prev) =>
      prev.historyPaging
        ? {
            ...prev,
            historyPaging: {
              ...prev.historyPaging,
              hasMore: terminal ? false : prev.historyPaging.hasMore,
              loading: false,
            },
          }
        : prev,
    );
  }
}

export function maybePrefetchOlderHistory(entry: PoolEntry): void {
  if (entry.cancelled) return;
  const paging = entry.state.historyPaging;
  if (!paging || paging.loading || !paging.hasMore || !paging.cursor) return;
  const cursor = paging.cursor;
  if (entry.historyPrefetch?.cursor === cursor) return;
  if (entry.historyPrefetchInFlight?.cursor === cursor) return;
  const done = (async () => {
    try {
      const page = await api.getChatHistory(
        entry.chatId,
        cursor,
        HISTORY_PAGE_SIZE,
      );
      if (entries.get(entry.chatId) !== entry) return;
      if (entry.historyPrefetchInFlight?.cursor !== cursor) return;
      entry.historyPrefetchInFlight = null;
      if (page) entry.historyPrefetch = { cursor, page };
    } catch {
      if (entries.get(entry.chatId) !== entry) return;
      if (entry.historyPrefetchInFlight?.cursor === cursor) {
        entry.historyPrefetchInFlight = null;
      }
    }
  })();
  entry.historyPrefetchInFlight = { cursor, done };
}

function prependHistoryPage(entry: PoolEntry, page: ChatHistoryPage): void {
  const fragment: TimelineItem[] = [];
  const blockCounts = new Map<string, number>();
  for (const raw of page.events) {
    const event = raw as ServerEvent;
    if (!markFrameHeld(entry, event)) continue;
    if (event.type === "user_message") {
      const display = event.sender?.display;
      if (event.sent_at && display) {
        const key = `user:${event.sent_at}·${display}·${event.text}`;
        if (entry.seenIds.has(key)) continue;
        entry.seenIds.add(key);
        fragment.push({
          kind: "user",
          id: crypto.randomUUID(),
          ...(event.entry_id ? { entryId: event.entry_id } : {}),
          text: event.text,
          sender: { display },
          sentAt: event.sent_at,
        });
        continue;
      }
      fragment.push({
        kind: "user",
        id: crypto.randomUUID(),
        ...(event.entry_id ? { entryId: event.entry_id } : {}),
        text: event.text,
        sentAt: event.sent_at,
      });
    } else if (event.type === "assistant_message") {
      const eventKey = `evt:${event.message_id}:${eventContentHash(event.content)}`;
      if (entry.seenIds.has(eventKey)) continue;
      entry.seenIds.add(eventKey);
      const startIndex = blockCounts.get(event.message_id) ?? 0;
      const items = itemsFromBlocks(
        event.message_id,
        event.content,
        startIndex,
        event.sent_at,
        event.parent_tool_use_id,
      ).map((item) =>
        item.kind === "tool" && entry.orphanToolResults.has(item.id)
          ? { ...item, result: entry.orphanToolResults.get(item.id) }
          : item,
      );
      blockCounts.set(event.message_id, startIndex + event.content.length);
      const fresh = items.filter((item) => !entry.seenIds.has(item.id));
      for (const item of fresh) {
        entry.seenIds.add(item.id);
        entry.orphanToolResults.delete(item.id);
      }
      fragment.push(...fresh);
    } else if (event.type === "tool_result") {
      let matched = false;
      for (let i = fragment.length - 1; i >= 0; i--) {
        const item = fragment[i]!;
        if (item.kind === "tool" && item.id === event.tool_use_id) {
          fragment[i] = {
            ...item,
            result: { content: event.content, isError: event.is_error },
          };
          matched = true;
          break;
        }
      }
      if (!matched) {
        entry.orphanToolResults.set(event.tool_use_id, {
          content: event.content,
          isError: event.is_error,
        });
      }
    } else if (event.type === "task_status") {
      const updated = withTaskStatus(fragment, event);
      fragment.splice(0, fragment.length, ...updated);
    } else if (event.type === "summary_boundary") {
      if (!event.id) continue;
      const key = `summary:${event.id}`;
      if (entry.seenIds.has(key)) continue;
      entry.seenIds.add(key);
      fragment.push({ kind: "summary_marker", id: event.id });
    }
  }
  setState(entry, (prev) => ({
    ...prev,
    timeline: fragment.length ? [...fragment, ...prev.timeline] : prev.timeline,
    historyPaging: {
      cursor: page.oldest_uuid,
      hasMore: page.has_more && page.oldest_uuid !== null,
      loading: false,
    },
  }));
}
