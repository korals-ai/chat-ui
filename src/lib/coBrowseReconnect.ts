import { useEffect, useState } from "react";

// The co-browse socket's reconnect policy. The dispatcher accepts the socket
// before it authenticates or dials the live view, so `onopen` proves
// nothing: progress is the first browser_frame, and only that resets the
// attempt count (the backoff resets on the first real server frame, never
// on onopen).
//
// Close codes shared with the server's co-browse socket:
// - 4503 warming_up: the workspace is starting; retried with backoff.
// - 4502 browser_view_unavailable: the live view could not be opened (the
//   dispatcher could not dial it, or the roster names none). Terminal: a
//   person retries.
// - 1000 ended, 4401 unauthorized, 4402 billing, 4403 no access: terminal.
// Any other close is retried with backoff, at most
// COBROWSE_RECONNECT_MAX_ATTEMPTS times without a picture in between.

const COBROWSE_WARMING_CLOSE = 4503;
const COBROWSE_UNAVAILABLE_CLOSE = 4502;
export const COBROWSE_RECONNECT_MAX_ATTEMPTS = 8;
// How long the viewer waits with no picture before it says so (Skyvern's
// VNC_CONNECT_HINT_DELAY_MS).
export const COBROWSE_SLOW_HINT_MS = 15_000;

export type CoBrowseClosedReason =
  | "ended"
  | "unauthorized"
  | "billing"
  | "authz"
  | "unavailable"
  | "lost";

const TERMINAL_CLOSE: Record<number, Exclude<CoBrowseClosedReason, "lost">> = {
  1000: "ended",
  4401: "unauthorized",
  4402: "billing",
  4403: "authz",
  [COBROWSE_UNAVAILABLE_CLOSE]: "unavailable",
};

type CoBrowseCloseVerdict =
  | { kind: "closed"; reason: CoBrowseClosedReason }
  | { kind: "retry"; warming: boolean };

/** What a closed socket leads to. `attempts` is the reconnects made since
 *  the last picture; `ended` is a session the person ended themselves. */
export function coBrowseCloseVerdict(
  code: number,
  attempts: number,
  ended: boolean,
): CoBrowseCloseVerdict {
  if (ended) return { kind: "closed", reason: "ended" };
  const terminal = TERMINAL_CLOSE[code];
  if (terminal) return { kind: "closed", reason: terminal };
  if (attempts >= COBROWSE_RECONNECT_MAX_ATTEMPTS)
    return { kind: "closed", reason: "lost" };
  return { kind: "retry", warming: code === COBROWSE_WARMING_CLOSE };
}

/** True once `waiting` has held for COBROWSE_SLOW_HINT_MS without a break. */
export function useCoBrowseSlow(waiting: boolean): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), COBROWSE_SLOW_HINT_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [waiting]);
  return slow;
}
