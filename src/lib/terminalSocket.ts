import { wsBase } from "@/lib/runtimeConfig";

/** The socket's one subprotocol; the edge replaces the bearer offer with it. */
const TERMINAL_PROTOCOL = "terminal";

export function terminalUrl(tenantId: string): string {
  return `${wsBase()}/api/tenants/${encodeURIComponent(tenantId)}/terminal`;
}

/**
 * What the page offers: the protocol the pod echoes, and the sign-in (a
 * browser cannot set Authorization on a WebSocket). No `tenant.`: the URL
 * alone names the workspace.
 */
export function terminalSubprotocols(accessToken: string): string[] {
  return [TERMINAL_PROTOCOL, `bearer.${accessToken}`];
}

export function resizeFrame(cols: number, rows: number): string {
  return JSON.stringify({ type: "resize", cols, rows });
}

/** A text message from the server: the shell ended, or a refusal. */
type TerminalServerFrame =
  | { type: "exit"; status: number | null }
  | { type: "error"; code: string; message: string }
  | { type: "warming_up" };

export function decodeTerminalFrame(raw: string): TerminalServerFrame | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const f = parsed as Record<string, unknown>;
  if (f.type === "exit") {
    return {
      type: "exit",
      status: typeof f.status === "number" ? f.status : null,
    };
  }
  if (f.type === "error" && typeof f.code === "string") {
    return {
      type: "error",
      code: f.code,
      message: typeof f.message === "string" ? f.message : "",
    };
  }
  if (f.type === "warming_up") return { type: "warming_up" };
  return null;
}

/**
 * What a close means. Before the shell ever opened, a waking workspace
 * (4503) or a dropped upgrade is retried: nothing was lost. Once it opened,
 * a new connection is a new shell, so the page offers it instead of
 * reconnecting by itself. A refusal (4401/4402/4403) or the shell's exit
 * ends the tab until the person asks again.
 */
type TerminalCloseOutcome = "retry" | "refused" | "ended" | "lost";

export function terminalCloseOutcome(
  code: number,
  everOpened: boolean,
): TerminalCloseOutcome {
  if (code === 4401 || code === 4402 || code === 4403) return "refused";
  if (code === 1000) return "ended";
  return everOpened ? "lost" : "retry";
}

/** Keystrokes and terminal replies as the bytes the shell reads. */
const encoder = new TextEncoder();
export function encodeInput(data: string): Uint8Array {
  return encoder.encode(data);
}

/** xterm's binary events (mouse reports) are one char per byte. */
export function encodeBinaryInput(data: string): Uint8Array {
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) out[i] = data.charCodeAt(i) & 0xff;
  return out;
}
