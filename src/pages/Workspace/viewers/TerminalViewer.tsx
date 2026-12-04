import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import { useCallback, useEffect, useRef, useState } from "react";

import { t } from "@/i18n";
import {
  decodeTerminalFrame,
  encodeBinaryInput,
  encodeInput,
  resizeFrame,
  terminalCloseOutcome,
  terminalSubprotocols,
  terminalUrl,
} from "@/lib/terminalSocket";

interface Props {
  tenantId: string;
  accessToken: string | null;
  /** Whether this terminal's tab is the one shown. */
  active: boolean;
}

type Conn =
  | { state: "connecting" }
  | { state: "waking" }
  | { state: "open" }
  | { state: "ended"; status: number | null }
  | { state: "lost" }
  | { state: "refused"; message: string };

const RETRY_BASE_MS = 500;
const RETRY_MAX_MS = 8_000;
/** How long a first connect keeps retrying: a wake from a park. */
const RETRY_WINDOW_MS = 240_000;

function retryDelayMs(attempt: number): number {
  return Math.min(RETRY_BASE_MS * 2 ** attempt, RETRY_MAX_MS);
}

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

/**
 * One shell in the person's workspace, as their own login: the same SSH
 * server desktop SSH reaches, over the terminal socket. A keystroke is
 * attention; an open tab nobody types in lets the workspace sleep.
 */
export default function TerminalViewer({
  tenantId,
  accessToken,
  active,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const tokenRef = useRef(accessToken);
  const [conn, setConn] = useState<Conn>({ state: "connecting" });
  const [session, setSession] = useState(0);

  useEffect(() => {
    tokenRef.current = accessToken;
  }, [accessToken]);

  const sendResize = useCallback(() => {
    const term = termRef.current;
    const ws = wsRef.current;
    if (!term || !ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(resizeFrame(term.cols, term.rows));
  }, []);

  const fit = useCallback(() => {
    const host = hostRef.current;
    if (!host || host.clientWidth === 0 || host.clientHeight === 0) return;
    fitRef.current?.fit();
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const term = new Terminal({
      cursorBlink: true,
      fontFamily:
        'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
      fontSize: 13,
      scrollback: 5000,
      theme: {
        background: cssVar("--color-background") || undefined,
        foreground: cssVar("--color-text") || undefined,
        cursor: cssVar("--color-accent") || undefined,
      },
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(host);
    termRef.current = term;
    fitRef.current = fitAddon;
    fit();
    const send = (bytes: Uint8Array) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(bytes);
    };
    const data = term.onData((d) => send(encodeInput(d)));
    const binary = term.onBinary((d) => send(encodeBinaryInput(d)));
    const resized = term.onResize(() => sendResize());
    const observer = new ResizeObserver(() => fit());
    observer.observe(host);
    return () => {
      observer.disconnect();
      data.dispose();
      binary.dispose();
      resized.dispose();
      term.dispose();
      termRef.current = null;
      fitRef.current = null;
    };
  }, [fit, sendResize]);

  useEffect(() => {
    if (!active) return;
    fit();
    termRef.current?.focus();
  }, [active, fit]);

  useEffect(() => {
    let cancelled = false;
    let everOpened = false;
    let attempt = 0;
    const startedAt = Date.now();
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let refusal: string | null = null;
    let exitStatus: number | null = null;

    const connect = () => {
      if (cancelled) return;
      const token = tokenRef.current;
      if (!token) {
        setConn({ state: "refused", message: t("terminalSignIn") });
        return;
      }
      const ws = new WebSocket(
        terminalUrl(tenantId),
        terminalSubprotocols(token),
      );
      ws.binaryType = "arraybuffer";
      wsRef.current = ws;
      ws.onopen = () => {
        if (cancelled) return;
        everOpened = true;
        attempt = 0;
        setConn({ state: "open" });
        sendResize();
      };
      ws.onmessage = (ev) => {
        if (cancelled) return;
        if (ev.data instanceof ArrayBuffer) {
          termRef.current?.write(new Uint8Array(ev.data));
          return;
        }
        const frame = decodeTerminalFrame(String(ev.data));
        if (frame?.type === "exit") exitStatus = frame.status;
        else if (frame?.type === "error") refusal = frame.message;
        else if (frame?.type === "warming_up") setConn({ state: "waking" });
      };
      ws.onclose = (ev) => {
        if (cancelled) return;
        wsRef.current = null;
        const outcome = terminalCloseOutcome(ev.code, everOpened);
        if (outcome === "refused") {
          setConn({
            state: "refused",
            message: refusal ?? t("terminalRefused"),
          });
        } else if (outcome === "ended") {
          setConn({ state: "ended", status: exitStatus });
        } else if (
          outcome === "lost" ||
          Date.now() - startedAt >= RETRY_WINDOW_MS
        ) {
          setConn({ state: "lost" });
        } else {
          setConn(
            ev.code === 4503 ? { state: "waking" } : { state: "connecting" },
          );
          retryTimer = setTimeout(connect, retryDelayMs(attempt));
          attempt += 1;
        }
      };
    };

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConn({ state: "connecting" });
    termRef.current?.reset();
    connect();
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      wsRef.current?.close(1000);
      wsRef.current = null;
    };
  }, [tenantId, session, sendResize]);

  const message =
    conn.state === "connecting"
      ? t("terminalConnecting")
      : conn.state === "waking"
        ? t("terminalWaking")
        : conn.state === "ended"
          ? t("terminalEnded")
          : conn.state === "lost"
            ? t("terminalLost")
            : conn.state === "refused"
              ? conn.message
              : null;
  const canReopen =
    conn.state === "ended" || conn.state === "lost" || conn.state === "refused";

  return (
    <div
      className="relative h-full w-full bg-[var(--color-background)]"
      data-testid="terminal-viewer"
      data-conn={conn.state}
    >
      <div ref={hostRef} className="absolute inset-0 p-2" />
      {message && (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text)]">
          <span data-testid="terminal-status">{message}</span>
          {canReopen && (
            <button
              type="button"
              data-testid="terminal-reopen"
              onClick={() => setSession((s) => s + 1)}
              className="rounded border border-[var(--color-border)] px-2 py-0.5 hover:bg-[var(--color-surface-2)]"
            >
              {t("terminalReopen")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
