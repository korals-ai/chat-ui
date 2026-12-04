// Entry ids and de-dup keys: which frames a tab already holds, and the
// catch-up cursor it reconnects with.
import type { ServerEvent } from "@/types/agentBridge";

import { eventContentHash } from "./reduce";
import type { PoolEntry } from "./types";

// The dispatcher closes 4400 bad_cursor on any other after_entry_id.
const ENTRY_ID_CURSOR = /^[A-Za-z0-9._:-]{1,128}$/;

export function entryIdOf(event: ServerEvent): string | null {
  if (
    event.type !== "user_message" &&
    event.type !== "assistant_message" &&
    event.type !== "tool_result"
  )
    return null;
  return typeof event.entry_id === "string" && event.entry_id
    ? event.entry_id
    : null;
}

function entryKey(entryId: string): string {
  return `entry:${entryId}`;
}

// One entry can carry several tool_result frames (one per tool_use_id), so a
// tab holding part of an entry still takes the rest of it.
function frameKey(event: ServerEvent): string | null {
  const entryId = entryIdOf(event);
  if (entryId === null) return null;
  return event.type === "tool_result"
    ? `${entryKey(entryId)}:${event.tool_use_id}`
    : entryKey(entryId);
}

export function holdsEntry(entry: PoolEntry, event: ServerEvent): boolean {
  const entryId = entryIdOf(event);
  return entryId !== null && entry.seenIds.has(entryKey(entryId));
}

export function markFrameHeld(entry: PoolEntry, event: ServerEvent): boolean {
  const key = frameKey(event);
  if (key === null) return true;
  if (entry.seenIds.has(key)) return false;
  entry.seenIds.add(key);
  entry.seenIds.add(entryKey(entryIdOf(event)!));
  return true;
}

export function admitEntry(entry: PoolEntry, event: ServerEvent): boolean {
  if (!markFrameHeld(entry, event)) return false;
  const entryId = entryIdOf(event);
  if (entryId !== null && ENTRY_ID_CURSOR.test(entryId))
    entry.lastEntryId = entryId;
  return true;
}

export function cursorFor(entry: PoolEntry): string | null {
  return entry.lastEntryId === entry.refusedCursor ? null : entry.lastEntryId;
}

export function replayEventKey(event: ServerEvent): string | null {
  const entryId = entryIdOf(event);
  if (entryId !== null) return entryKey(entryId);
  if (event.type === "user_message") {
    const display = event.sender?.display;
    return event.sent_at && display
      ? `user:${event.sent_at}·${display}·${event.text}`
      : null;
  }
  if (event.type === "assistant_message") {
    return `evt:${event.message_id}:${eventContentHash(event.content)}`;
  }
  if (event.type === "summary_boundary") {
    return event.id ? `summary:${event.id}` : null;
  }
  return null;
}
