// Sign-in renewal on an open socket (POST .../reauth, then an auth frame), or
// a rebuilt socket with the newest token when the pod cannot take it in band.
import { api } from "@/lib/api";
import { logger } from "@/lib/log";
import type { AuthCommand } from "@/types/agentBridge";

import { reconnectWithRenewedToken } from "./connect";
import { flushEvents } from "./replay";
import type { PoolEntry } from "./types";

const log = logger("chatPool");

// The pod's in-band re-auth (POST .../reauth, then auth{jti}). Not "reauth":
// that name once meant an auth frame carrying the sign-in token itself.
const REAUTH_CAPABILITY = "reauth_jti";

export const BEARER_ROTATED_CLOSE = {
  code: 4543,
  reason: "bearer_rotated",
} as const;

// reauthInPlace keeps the entry, and the socket when it is open on a peer
// that advertised reauth: the renewed sign-in goes through the edge's check
// (POST .../reauth), whose answer, the pushed bind's jti, rides the socket as
// an auth frame. Anything short of that, a failed call or a 4401 on the
// frame, rebuilds the socket with the new token and keeps the timeline, as
// a server-side cut does.
export function reauthInPlace(entry: PoolEntry, accessToken: string): boolean {
  const ws = entry.ws;
  if (
    ws === null ||
    ws.readyState === WebSocket.CLOSING ||
    ws.readyState === WebSocket.CLOSED
  ) {
    entry.accessToken = accessToken;
    if (entry.authRefused) reconnectWithRenewedToken(entry);
    return true;
  }
  if (
    ws.readyState === WebSocket.OPEN &&
    entry.capabilities.has(REAUTH_CAPABILITY)
  ) {
    entry.accessToken = accessToken;
    if (entry.renewingSocket !== ws) void renewOnSocket(entry, ws, accessToken);
    return true;
  }
  return false;
}

async function renewOnSocket(
  entry: PoolEntry,
  ws: WebSocket,
  accessToken: string,
): Promise<void> {
  entry.renewingSocket = ws;
  try {
    for (;;) {
      let jti: string;
      try {
        ({ jti } = await api.reauthChat(entry.chatId, accessToken));
      } catch (err) {
        if (entry.cancelled || entry.ws !== ws) return;
        log.warn(
          "chat %s sign-in renewal refused at the edge; reconnecting: %s",
          entry.chatId,
          err instanceof Error ? err.message : String(err),
        );
        rebuildSocketWithRenewedToken(entry);
        return;
      }
      if (
        entry.cancelled ||
        entry.ws !== ws ||
        ws.readyState !== WebSocket.OPEN
      )
        return;
      if (entry.accessToken !== null && entry.accessToken !== accessToken) {
        // Rotated again while the edge was checking: the check runs again
        // on the newest sign-in before anything rides the socket.
        accessToken = entry.accessToken;
        continue;
      }
      const auth: AuthCommand = { type: "auth", jti };
      entry.authSent.push(accessToken);
      ws.send(JSON.stringify(auth));
      return;
    }
  } finally {
    if (entry.renewingSocket === ws) entry.renewingSocket = null;
  }
}

// rebuildSocketWithRenewedToken closes the socket as a rotation without
// reauth does and reconnects the same entry with its newest token, so the
// timeline stays and the catch-up cursor fills the gap.
function rebuildSocketWithRenewedToken(entry: PoolEntry): void {
  flushEvents(entry);
  const ws = entry.ws;
  entry.ws = null;
  ws?.close(BEARER_ROTATED_CLOSE.code, BEARER_ROTATED_CLOSE.reason);
  reconnectWithRenewedToken(entry);
}
