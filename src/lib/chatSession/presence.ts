// Presence: the frame an open tab sends on the interval the pod advertises.
import { logger } from "@/lib/log";
import type { HelloAckEvent, PresenceCommand } from "@/types/agentBridge";

import { entries } from "./store";

const log = logger("chatPool");

const PRESENCE_CAPABILITY = "presence";
const PRESENCE_FRAME = JSON.stringify({
  type: "presence",
} satisfies PresenceCommand);

export function presenceIntervalMs(
  capabilities: ReadonlySet<string>,
  event: HelloAckEvent,
): number | null {
  if (!capabilities.has(PRESENCE_CAPABILITY)) return null;
  const interval: unknown = event.presence_interval_s;
  if (typeof interval === "number" && Number.isFinite(interval) && interval > 0)
    return interval * 1000;
  log.warn(
    "hello_ack advertises presence without a positive presence_interval_s (got %s); not sending presence",
    String(interval),
  );
  return null;
}

export function sendPresenceToOpenSessions(): void {
  const now = Date.now();
  for (const entry of entries.values()) {
    if (entry.cancelled) continue;
    const ws = entry.ws;
    const interval = entry.presenceIntervalMs;
    if (!ws || ws.readyState !== WebSocket.OPEN || interval === null) continue;
    if (
      entry.lastPresenceSentAt !== null &&
      now - entry.lastPresenceSentAt < interval
    )
      continue;
    ws.send(PRESENCE_FRAME);
    entry.lastPresenceSentAt = now;
  }
}
