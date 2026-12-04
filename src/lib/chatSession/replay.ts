// Incoming frames: buffered per animation frame, de-duplicated against what
// the tab holds, and a replay window that skips past it filled over /history.
import { api } from "@/lib/api";
import { logger } from "@/lib/log";
import type { HistorySliceEvent, ServerEvent } from "@/types/agentBridge";

import { admitEntry, entryIdOf, holdsEntry, replayEventKey } from "./entryKeys";
import { HISTORY_PAGE_SIZE, maybePrefetchOlderHistory } from "./history";
import { applyEvent, isOwnerOnlyRefusal } from "./reduce";
import {
  isLive,
  ownerOnlyRefusalListeners,
  setState,
  turnCompleteListeners,
} from "./store";
import type { HistoryPaging, PoolEntry } from "./types";

const log = logger("chatPool");

const FLUSH_EVENTS_MS = 16;

export function bufferEvent(entry: PoolEntry, event: ServerEvent): void {
  entry.pendingEvents.push(event);
  if (entry.flushTimer == null) {
    entry.flushTimer = window.setTimeout(
      () => flushEvents(entry),
      FLUSH_EVENTS_MS,
    );
  }
}

const LIVE_ONLY_EVENT_TYPES = new Set([
  "status",
  "turn_complete",
  "permission_request",
  "permission_resolved",
  "context_status",
]);

// The index of the replay's first content frame when the tab does not hold
// it (the window does not reach what the tab shows), else -1.
function findReplayGap(entry: PoolEntry, batch: ServerEvent[]): number {
  for (let i = 0; i < batch.length; i++) {
    const event = batch[i]!;
    if (event.type === "history_slice") {
      entry.gapCheckPending =
        entry.state.timeline.length > 0 && event.after_entry_id === undefined;
      entry.replaySlice = event;
      continue;
    }
    if (!entry.gapCheckPending) continue;
    const key = replayEventKey(event);
    if (key !== null) {
      entry.gapCheckPending = false;
      if (!entry.seenIds.has(key)) return i;
      continue;
    }
    if (LIVE_ONLY_EVENT_TYPES.has(event.type)) {
      entry.gapCheckPending = false;
    }
  }
  return -1;
}

function resetReplayTracking(entry: PoolEntry): void {
  entry.seenIds = new Set();
  entry.messageBlockCounts = new Map();
  entry.orphanToolResults = new Map();
  entry.historyPrefetch = null;
  entry.historyPrefetchInFlight = null;
  entry.lastEntryId = null;
}

function slicePaging(slice: HistorySliceEvent | null): HistoryPaging | null {
  if (slice === null) return null;
  return {
    cursor: slice.oldest_uuid,
    hasMore: slice.has_more && slice.oldest_uuid !== null,
    loading: false,
  };
}

// A window that starts past everything the tab holds (a cursor more than the
// pod's replay bound behind, e.g. after a 4429) leaves a hole between the two.
// The window and every frame after it wait while /history is paged back to an
// entry the tab holds; then the missing entries and the waiting frames are
// applied in order. Only a tab that holds entry ids can find that overlap.
function canFillHole(entry: PoolEntry, gapEvent: ServerEvent): boolean {
  const slice = entry.replaySlice;
  return (
    entry.lastEntryId !== null &&
    entryIdOf(gapEvent) !== null &&
    slice !== null &&
    slice.has_more &&
    slice.oldest_uuid !== null
  );
}

const HOLE_FILL_MAX_PAGES = 20;

async function fillHole(entry: PoolEntry, before: string): Promise<void> {
  const pages: ServerEvent[][] = [];
  let cursor: string | null = before;
  let reached = false;
  try {
    for (let n = 0; n < HOLE_FILL_MAX_PAGES && cursor !== null; n++) {
      const page = await api.getChatHistory(
        entry.chatId,
        cursor,
        HISTORY_PAGE_SIZE,
      );
      if (!isLive(entry)) return;
      const events = page.events as ServerEvent[];
      let lastHeld = events.length - 1;
      while (lastHeld >= 0 && !holdsEntry(entry, events[lastHeld]!)) lastHeld--;
      if (lastHeld >= 0) {
        pages.unshift(events.slice(lastHeld + 1));
        reached = true;
        break;
      }
      pages.unshift(events);
      cursor = page.has_more ? page.oldest_uuid : null;
    }
  } catch (err) {
    log.warn("chat %s hole fill failed: %s", entry.chatId, String(err));
  }
  if (!isLive(entry) || entry.holeFill === null) return;
  const queue = entry.holeFill.queue;
  entry.holeFill = null;
  if (reached) {
    log.info(
      "chat %s filled a replay hole with %d event(s)",
      entry.chatId,
      pages.flat().length,
    );
    entry.pendingEvents.unshift(...pages.flat(), ...queue);
    flushEvents(entry);
    return;
  }
  log.info(
    "replay gap chat=%s not reached over /history — rebuilding from newest window",
    entry.chatId,
  );
  resetReplayTracking(entry);
  applyBatch(entry, queue, true);
  flushEvents(entry);
}

export function flushEvents(entry: PoolEntry): void {
  if (entry.flushTimer != null) {
    window.clearTimeout(entry.flushTimer);
    entry.flushTimer = null;
  }
  if (entry.pendingEvents.length === 0) return;
  const batch = entry.pendingEvents.splice(0);
  if (entry.holeFill !== null) {
    entry.holeFill.queue.push(...batch);
    return;
  }
  const gapAt = findReplayGap(entry, batch);
  if (gapAt >= 0 && canFillHole(entry, batch[gapAt]!)) {
    entry.holeFill = { queue: batch.splice(gapAt) };
    void fillHole(entry, entry.replaySlice!.oldest_uuid!);
    applyBatch(entry, batch, false);
    return;
  }
  if (gapAt >= 0) {
    log.info(
      "replay gap detected chat=%s — rebuilding from newest window",
      entry.chatId,
    );
    resetReplayTracking(entry);
  }
  applyBatch(entry, batch, gapAt >= 0);
}

function applyBatch(
  entry: PoolEntry,
  batch: ServerEvent[],
  rebuild: boolean,
): void {
  const admitted = batch.filter((event) => admitEntry(entry, event));
  setState(entry, (prev) => {
    const base = rebuild
      ? { ...prev, timeline: [], historyPaging: slicePaging(entry.replaySlice) }
      : prev;
    return admitted.reduce((state, event) => {
      try {
        return applyEvent(
          state,
          event,
          entry.seenIds,
          entry.messageBlockCounts,
        );
      } catch {
        return state;
      }
    }, base);
  });
  maybePrefetchOlderHistory(entry);
  for (const event of admitted) {
    if (event.type !== "turn_complete") continue;
    for (const fn of turnCompleteListeners) {
      try {
        fn(entry.chatId, event);
      } catch {
        /* listener-owned failure */
      }
    }
  }
  if (admitted.some(isOwnerOnlyRefusal)) {
    for (const fn of ownerOnlyRefusalListeners) {
      try {
        fn(entry.chatId);
      } catch {
        /* listener-owned failure */
      }
    }
  }
}
