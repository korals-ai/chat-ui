import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Globe, Keyboard, MoreHorizontal, X } from "lucide-react";
import { t } from "@/i18n";
import { useCallback, useEffect, useRef, useState } from "react";

import { TouchGesture } from "./touchGesture";
import {
  clientToRemote,
  controlFrame,
  isPasteChord,
  isPrintable,
  keyFrame,
  mouseButton,
  mouseFrame,
  pasteFrame,
  resizeFrame,
  wheelFrame,
} from "@cobrowse/input";
import { paintFrame } from "@cobrowse/paint";
import { wsBase } from "@/lib/runtimeConfig";
import {
  decodeServerFrame,
  type BrowserFrameAck,
  type BrowserTabInfo,
  type CoBrowseClientFrame,
} from "@cobrowse/protocol";
import { tenantSubprotocols } from "@/auth/activeTenant";
import {
  coBrowseStripState,
  useCoBrowseView,
  type CoBrowseStripState,
} from "@/lib/coBrowseView";
import {
  coBrowseCloseVerdict,
  useCoBrowseSlow,
  type CoBrowseClosedReason,
} from "@/lib/coBrowseReconnect";
import { cn } from "@/lib/utils";

interface Props {
  chatId: string;
  accessToken: string | null;
  canDrive: boolean;
  /** The chat's latest turn used the browser and is still running. */
  live: boolean;
  onHide?: () => void;
  onEnd?: () => void;
}

type Conn = "connecting" | "open" | "warming" | "reconnecting" | "closed";
type AgentState = "acting" | "paused" | "idle";
type ClosedReason = CoBrowseClosedReason | null;

const RECONNECT_BASE_MS = 500;
const RECONNECT_MAX_MS = 10_000;

function reconnectDelayMs(attempt: number): number {
  const base = Math.min(RECONNECT_BASE_MS * 2 ** attempt, RECONNECT_MAX_MS);
  return Math.round(base * (0.8 + Math.random() * 0.4));
}

type CanvasCursor =
  | "crosshair"
  | "pointer"
  | "text"
  | "wait"
  | "progress"
  | "help"
  | "move"
  | "grab"
  | "grabbing"
  | "not-allowed"
  | "ns-resize"
  | "ew-resize"
  | "nesw-resize"
  | "nwse-resize"
  | "col-resize"
  | "row-resize"
  | "zoom-in"
  | "zoom-out"
  | "all-scroll";

const MIRRORED_CURSORS = new Set<CanvasCursor>([
  "crosshair",
  "pointer",
  "text",
  "wait",
  "progress",
  "help",
  "move",
  "grab",
  "grabbing",
  "not-allowed",
  "ns-resize",
  "ew-resize",
  "nesw-resize",
  "nwse-resize",
  "col-resize",
  "row-resize",
  "zoom-in",
  "zoom-out",
  "all-scroll",
]);

function remoteCursorToCss(raw: string): CanvasCursor {
  return MIRRORED_CURSORS.has(raw as CanvasCursor)
    ? (raw as CanvasCursor)
    : "crosshair";
}

function buildCoBrowseWsUrl(chatId: string): string {
  return `${wsBase()}/api/chats/${chatId}/cobrowse`;
}

export default function CoBrowseViewer({
  chatId,
  accessToken,
  canDrive,
  live,
  onHide,
  onEnd,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const viewRef = useRef<HTMLDivElement | null>(null);
  const lastSentSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const resizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frameSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endedRef = useRef(false);
  const [conn, setConn] = useState<Conn>("connecting");
  const [closedReason, setClosedReason] = useState<ClosedReason>(null);
  const [hasFrame, setHasFrame] = useState(false);
  const [cursor, setCursor] = useState<CanvasCursor>("crosshair");
  const [retryNonce, setRetryNonce] = useState(0);
  const [agentState, setAgentState] = useState<AgentState>("idle");
  const [help, setHelp] = useState<string | null>(null);
  const [tabs, setTabs] = useState<BrowserTabInfo[] | null>(null);
  const [urlDraft, setUrlDraft] = useState("");

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    let attempt = 0;
    const subprotocols = [`bearer.${accessToken}`, ...tenantSubprotocols()];

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConn("connecting");
    setClosedReason(null);

    const onClosed = (code: number) => {
      const verdict = coBrowseCloseVerdict(code, attempt, endedRef.current);
      if (verdict.kind === "closed") {
        setConn("closed");
        setClosedReason(verdict.reason);
        return;
      }
      const delay = reconnectDelayMs(attempt);
      attempt += 1;
      setConn(verdict.warming ? "warming" : "reconnecting");
      reconnectTimerRef.current = setTimeout(connect, delay);
    };

    function connect() {
      if (cancelled || endedRef.current) return;
      setHasFrame(false);
      setTabs(null);
      setCursor("crosshair");
      const ws = new WebSocket(buildCoBrowseWsUrl(chatId), subprotocols);
      wsRef.current = ws;

      // Open is not progress: the dispatcher accepts every socket, then may
      // close it at once. The attempt count resets on the first picture.
      ws.onopen = () => {
        if (cancelled) return;
        setConn("open");
        setClosedReason(null);
      };

      ws.onmessage = (ev) => {
        if (cancelled) return;
        let parsed: unknown;
        try {
          parsed = JSON.parse(ev.data as string);
        } catch {
          return;
        }
        const frame = decodeServerFrame(parsed);
        if (!frame) return;
        if (frame.type === "browser_frame") {
          attempt = 0;
          frameSizeRef.current = { w: frame.w, h: frame.h };
          paintFrame(canvasRef.current, frame.data, frame.w, frame.h);
          setHasFrame(true);
          const ack: BrowserFrameAck = {
            type: "browser_frame_ack",
            frame_id: frame.frame_id,
          };
          if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(ack));
        } else if (frame.type === "browser_nav") {
          setUrlDraft(frame.url);
        } else if (frame.type === "browser_agent_state") {
          setAgentState(frame.state);
          setHelp(frame.help);
        } else if (frame.type === "browser_tabs") {
          setTabs(frame.tabs);
        } else if (frame.type === "browser_cursor") {
          setCursor(remoteCursorToCss(frame.cursor));
        } else if (frame.type === "error" && frame.code === "warming_up") {
          setConn("warming");
        }
      };

      ws.onclose = (ev) => {
        if (cancelled) return;
        wsRef.current = null;
        onClosed(ev.code);
      };
      ws.onerror = () => {};
    }

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      const ws = wsRef.current;
      wsRef.current = null;
      ws?.close();
    };
  }, [chatId, accessToken, retryNonce]);

  const retryConnect = useCallback(() => {
    endedRef.current = false;
    setRetryNonce((n) => n + 1);
  }, []);

  const paused = agentState === "paused";
  // View-only until the owner takes over: the page gets no input before
  // (the pool drops it too).
  const inControl = canDrive && paused;

  const sendDriver = useCallback(
    (frame: CoBrowseClientFrame) => {
      if (!canDrive) return;
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN)
        ws.send(JSON.stringify(frame));
    },
    [canDrive],
  );
  const send = useCallback(
    (frame: CoBrowseClientFrame) => {
      if (inControl) sendDriver(frame);
    },
    [inControl, sendDriver],
  );

  const setControlled = useCoBrowseView((s) => s.setControlled);
  const held = paused && conn === "open";
  useEffect(() => {
    setControlled(chatId, held);
    return () => setControlled(chatId, false);
  }, [chatId, held, setControlled]);

  const sendResize = useCallback(() => {
    const el = viewRef.current;
    const ws = wsRef.current;
    if (!el || !ws || ws.readyState !== WebSocket.OPEN) return;
    if (!canDrive) return;
    const w = Math.round(el.clientWidth);
    const h = Math.round(el.clientHeight);
    if (w <= 0 || h <= 0) return;
    if (w === lastSentSizeRef.current.w && h === lastSentSizeRef.current.h)
      return;
    lastSentSizeRef.current = { w, h };
    sendDriver(resizeFrame(w, h));
  }, [sendDriver, canDrive]);

  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current);
      resizeTimerRef.current = setTimeout(sendResize, 200);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current);
    };
  }, [sendResize]);

  useEffect(() => {
    if (conn !== "open") return;
    lastSentSizeRef.current = { w: 0, h: 0 };
    sendResize();
  }, [conn, sendResize]);

  const toRemote = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const { w, h } = frameSizeRef.current;
    if (!canvas) return { x: 0, y: 0 };
    return clientToRemote(
      clientX,
      clientY,
      canvas.getBoundingClientRect(),
      w,
      h,
    );
  }, []);

  // Touch is phone-style (touchGesture.ts): tap = click, long press = right
  // click, swipe = scroll. Mouse and pen keep the desktop mapping.
  const gestureRef = useRef(new TouchGesture());
  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const { x, y } = toRemote(e.clientX, e.clientY);
      if (e.pointerType === "touch") {
        const intent = gestureRef.current.move(x, y);
        if (intent?.kind === "scroll")
          send(wheelFrame(intent.x, intent.y, intent.dx, intent.dy));
        return;
      }
      send(mouseFrame("move", x, y));
    },
    [send, toRemote],
  );
  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      (e.target as HTMLElement).focus();
      const { x, y } = toRemote(e.clientX, e.clientY);
      if (e.pointerType === "touch") {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        gestureRef.current.down(x, y, e.timeStamp);
        return;
      }
      send(mouseFrame("down", x, y, mouseButton(e.button), e.detail || 1));
    },
    [send, toRemote],
  );
  const onPointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (e.pointerType === "touch") {
        const intent = gestureRef.current.up(e.timeStamp);
        if (intent?.kind === "click") {
          send(mouseFrame("down", intent.x, intent.y, intent.button));
          send(mouseFrame("up", intent.x, intent.y, intent.button));
        }
        return;
      }
      const { x, y } = toRemote(e.clientX, e.clientY);
      send(mouseFrame("up", x, y, mouseButton(e.button), e.detail || 1));
    },
    [send, toRemote],
  );
  const onPointerCancel = useCallback(() => gestureRef.current.cancel(), []);

  // Phones show no keyboard for a canvas: a hidden input the user focuses
  // from the toolbar relays typed text (Android sends key "Unidentified"
  // for letters, so text comes from the input value, not the key name).
  // While an IME composes (Gboard words, an RTL or CJK keyboard) the value
  // is a draft it still edits; clearing it then duplicates letters, so the
  // text goes once it is committed.
  const keyboardRef = useRef<HTMLInputElement | null>(null);
  const relayTyped = useCallback(
    (input: HTMLInputElement) => {
      const text = input.value;
      input.value = "";
      for (const ch of text) send(keyFrame("char", ch, "", ch));
    },
    [send],
  );
  const onKeyboardInput = useCallback(
    (e: React.FormEvent<HTMLInputElement>) => {
      if ((e.nativeEvent as InputEvent).isComposing) return;
      relayTyped(e.currentTarget);
    },
    [relayTyped],
  );
  const onKeyboardCompositionEnd = useCallback(
    (e: React.CompositionEvent<HTMLInputElement>) =>
      relayTyped(e.currentTarget),
    [relayTyped],
  );
  const onKeyboardKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== "Enter" && e.key !== "Backspace" && e.key !== "Tab") return;
      e.preventDefault();
      send(keyFrame("down", e.key, e.key));
      send(keyFrame("up", e.key, e.key));
    },
    [send],
  );
  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      const { x, y } = toRemote(e.clientX, e.clientY);
      send(wheelFrame(x, y, e.deltaX, e.deltaY));
    },
    [send, toRemote],
  );
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (isPasteChord(e)) return;
      e.preventDefault();
      send(keyFrame("down", e.key, e.code));
      if (isPrintable(e.key)) send(keyFrame("char", e.key, e.code, e.key));
    },
    [send],
  );
  const onKeyUp = useCallback(
    (e: React.KeyboardEvent) => {
      if (isPasteChord(e)) return;
      e.preventDefault();
      send(keyFrame("up", e.key, e.code));
    },
    [send],
  );

  useEffect(() => {
    if (!inControl) return;
    const onPaste = (e: ClipboardEvent) => {
      const canvas = canvasRef.current;
      if (!canvas || document.activeElement !== canvas) return;
      const frame = pasteFrame(e.clipboardData?.getData("text/plain") ?? "");
      e.preventDefault();
      if (frame) send(frame);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [send, inControl]);

  const takeOver = () => sendDriver(controlFrame("pause_agent"));
  const handBack = () => sendDriver(controlFrame("resume_agent"));

  const switchTab = (tabId: string) =>
    send({ type: "browser_switch_tab", tab_id: tabId });
  const closeTab = (tabId: string) =>
    send({ type: "browser_close_tab", tab_id: tabId });
  const newTab = () => send({ type: "browser_new_tab" });
  const navigate = (url: string) => {
    const u = url.trim();
    if (u) send({ type: "browser_navigate", url: u });
  };
  const endSession = () => {
    endedRef.current = true;
    sendDriver({ type: "browser_end_session" });
    onEnd?.();
  };

  const strip = coBrowseStripState({
    conn,
    hasFrame,
    tabs: tabs === null ? null : tabs.length,
    paused,
    help,
    live,
  });
  const slow = useCoBrowseSlow(
    strip === "starting" || strip === "reconnecting",
  );
  const pageInput = inControl
    ? {
        tabIndex: 0,
        onPointerMove,
        onPointerDown,
        onPointerUp,
        onPointerCancel,
        onWheel,
        onKeyDown,
        onKeyUp,
        onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      }
    : {};

  return (
    <div className="flex h-full flex-col bg-[var(--color-surface-2)]">
      {tabs !== null && tabs.length > 0 && (
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 pt-1">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={
                "group relative flex max-w-[180px] shrink-0 items-center gap-1.5 rounded-t border border-b-0 px-2 py-1 text-caption " +
                (inControl ? "cursor-pointer " : "") +
                (tab.active
                  ? "border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text)]"
                  : "border-transparent text-[var(--color-text-dim)] hover:bg-[var(--color-surface-2)]/60")
              }
              title={tab.url}
            >
              <button
                type="button"
                onClick={() => inControl && !tab.active && switchTab(tab.id)}
                className="min-w-0 cursor-[inherit] truncate text-start after:absolute after:inset-0 after:rounded-t"
              >
                {tab.title || tab.url || t("viewersCoBrowseNewTab")}
              </button>
              {inControl && (
                <button
                  type="button"
                  onClick={() => closeTab(tab.id)}
                  aria-label={t("closeTab")}
                  className="relative z-[1] shrink-0 rounded px-0.5 opacity-0 hover:bg-[var(--color-border)] group-hover:opacity-100"
                >
                  {CLOSE_GLYPH}
                </button>
              )}
            </div>
          ))}
          {inControl && (
            <button
              onClick={newTab}
              aria-label={t("viewersCoBrowseNewTab")}
              className="shrink-0 rounded px-1.5 py-1 text-[13px] text-[var(--color-text-dim)] hover:bg-[var(--color-surface-2)]"
            >
              +
            </button>
          )}
        </div>
      )}
      <div className="flex items-center gap-1 border-b border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-dim)]">
        <form
          className="min-w-0 flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            navigate(urlDraft);
          }}
        >
          <input
            value={inControl ? urlDraft : shownAddress(urlDraft)}
            onChange={(e) => setUrlDraft(e.target.value)}
            readOnly={!inControl}
            disabled={conn !== "open"}
            placeholder={
              inControl
                ? t("viewersCoBrowseAddressPlaceholderDriver")
                : t("viewersCoBrowseAddressPlaceholder")
            }
            spellCheck={false}
            dir="ltr"
            aria-label={t("viewersCoBrowseAddressBar")}
            className={cn(
              "w-full truncate rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs focus:outline-none disabled:opacity-50",
              inControl
                ? "text-[var(--color-text)] hover:border-[var(--color-border)] focus:border-[var(--color-border)] focus:bg-[var(--color-surface)]"
                : "text-[var(--color-text-dim)]",
            )}
          />
        </form>
        {inControl && coarsePointer() && (
          <button
            type="button"
            onClick={() => keyboardRef.current?.focus()}
            className={ICON_BUTTON}
            aria-label={t("keyboard")}
          >
            <Keyboard className="size-4" aria-hidden />
          </button>
        )}
        {onEnd && canDrive && (
          <MoreMenu disabled={conn !== "open"} onCloseAll={endSession} />
        )}
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            aria-label={t("viewersCoBrowseCloseView")}
            title={t("viewersCoBrowseCloseView")}
            className={ICON_BUTTON}
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
      <StatusStrip
        state={strip}
        help={help}
        canDrive={canDrive}
        closedReason={closedReason}
        slow={slow}
        onTakeOver={takeOver}
        onHandBack={handBack}
        onRetry={retryConnect}
      />
      <div
        ref={viewRef}
        className={cn(
          "relative flex flex-1 items-center justify-center overflow-hidden",
          inControl && "ring-2 ring-[var(--color-success)] ring-inset",
        )}
      >
        {inControl && (
          <input
            ref={keyboardRef}
            aria-label={t("keyboard")}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onInput={onKeyboardInput}
            onCompositionEnd={onKeyboardCompositionEnd}
            onKeyDown={onKeyboardKeyDown}
            // 16px: iOS zooms the page into a smaller focused input.
            className="pointer-events-none absolute bottom-0 h-px w-px text-[16px] opacity-0"
          />
        )}
        <canvas
          ref={canvasRef}
          className="max-h-full max-w-full object-contain outline-none"
          style={
            inControl ? { cursor, touchAction: "none" } : { cursor: "default" }
          }
          aria-label={t("browser")}
          {...pageInput}
        />
        {(strip === "starting" || strip === "reconnecting") && (
          <div
            data-testid="cobrowse-starting"
            className="absolute inset-0 flex items-center justify-center bg-[var(--color-surface-2)]"
          >
            <Globe
              aria-hidden
              className="size-8 animate-pulse text-[var(--color-text-dim)] motion-reduce:animate-none"
            />
          </div>
        )}
      </div>
    </div>
  );
}

const ICON_BUTTON =
  "flex size-7 shrink-0 items-center justify-center rounded text-[var(--color-text-dim)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] disabled:opacity-50 pointer-coarse:size-11";

// The address as people read it: no scheme, so a narrow bar keeps the host.
function shownAddress(url: string): string {
  return url.replace(/^https?:\/\//, "");
}

function MoreMenu({
  disabled,
  onCloseAll,
}: {
  disabled: boolean;
  onCloseAll: () => void;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={t("viewersCoBrowseMore")}
          title={t("viewersCoBrowseMore")}
          className={ICON_BUTTON}
        >
          <MoreHorizontal className="size-4" aria-hidden />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-[200px] rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-1 text-[13px] shadow-lg"
        >
          <DropdownMenu.Item
            disabled={disabled}
            onSelect={onCloseAll}
            className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-destructive outline-none focus:bg-[var(--color-surface-2)] data-[disabled]:cursor-default data-[disabled]:opacity-50"
          >
            {t("viewersCoBrowseCloseAll")}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

const STRIP_BUTTON =
  "shrink-0 rounded px-2.5 py-1 text-caption font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] pointer-coarse:min-h-11";

// One line that always names who is driving, with the one button that
// changes it at its end.
function StatusStrip({
  state,
  help,
  canDrive,
  closedReason,
  slow,
  onTakeOver,
  onHandBack,
  onRetry,
}: {
  state: CoBrowseStripState;
  help: string | null;
  canDrive: boolean;
  closedReason: ClosedReason;
  /** No picture yet, and it has been a while. */
  slow: boolean;
  onTakeOver: () => void;
  onHandBack: () => void;
  onRetry: () => void;
}) {
  const label = stripLabel(state, help, canDrive, closedReason);
  const hint =
    state === "browsing"
      ? canDrive
        ? t("viewersCoBrowseStripViewOnly")
        : t("viewersCoBrowseOwnerOnly")
      : slow && (state === "starting" || state === "reconnecting")
        ? t("viewersCoBrowseSlow")
        : null;
  let action: { text: string; onClick: () => void; tone: string } | null = null;
  if (
    state === "closed" &&
    (closedReason === "lost" || closedReason === "unavailable")
  )
    action = {
      text: t("retry"),
      onClick: onRetry,
      tone: "border border-[var(--color-border)] hover:bg-[var(--color-surface)]",
    };
  else if (canDrive && state === "needsYou")
    action = {
      text: t("viewersCoBrowseTakeControl"),
      onClick: onTakeOver,
      tone: "bg-[var(--color-attention)] text-[var(--color-background)] hover:opacity-90",
    };
  else if (canDrive && state === "inControl")
    action = {
      text: t("viewersCoBrowseHandBack"),
      onClick: onHandBack,
      tone: "bg-[var(--color-accent)] text-[var(--color-accent-foreground)] hover:bg-[var(--color-accent-hover)]",
    };
  else if (canDrive && state === "browsing")
    action = {
      text: t("viewersCoBrowseTakeControl"),
      onClick: onTakeOver,
      tone: "border border-[var(--color-border)] hover:bg-[var(--color-surface)]",
    };
  else if (canDrive && state === "finished")
    action = {
      text: t("viewersCoBrowseTakeControl"),
      onClick: onTakeOver,
      tone: "border border-[var(--color-border)] hover:bg-[var(--color-surface)]",
    };
  return (
    <div
      role="status"
      data-testid="cobrowse-strip"
      data-state={state}
      className={cn(
        "flex min-h-10 items-center gap-2 border-b border-[var(--color-border)] px-3 py-1.5 text-caption",
        state === "needsYou"
          ? "bg-[var(--color-attention-soft)]"
          : "bg-[var(--color-surface)]",
      )}
    >
      <StripMark state={state} />
      <span className="min-w-0 flex-1">
        <span
          dir="auto"
          className={cn(
            "line-clamp-2",
            state === "needsYou"
              ? "font-medium text-[var(--color-attention)]"
              : "text-[var(--color-text)]",
          )}
        >
          {label}
        </span>
        {hint && (
          <span className="block truncate text-[var(--color-text-dim)]">
            {hint}
          </span>
        )}
      </span>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className={cn(STRIP_BUTTON, action.tone)}
        >
          {action.text}
        </button>
      )}
    </div>
  );
}

function stripLabel(
  state: CoBrowseStripState,
  help: string | null,
  canDrive: boolean,
  reason: ClosedReason,
): string {
  switch (state) {
    case "starting":
      return t("viewersCoBrowseStarting");
    case "reconnecting":
      return t("viewersCoBrowseReconnecting");
    case "closed":
      return closedMessage(reason);
    case "pageClosed":
      return t("viewersCoBrowseStripPageClosed");
    case "needsYou":
      return t("viewersCoBrowseStripNeedsYou", { reason: help ?? "" });
    case "inControl":
      return canDrive
        ? t("viewersCoBrowseStripInControl")
        : t("viewersCoBrowseStripOwnerInControl");
    case "browsing":
      return t("viewersCoBrowseStripBrowsing");
    case "finished":
      return t("viewersCoBrowseStripFinished");
  }
}

function StripMark({ state }: { state: CoBrowseStripState }) {
  if (state === "starting" || state === "reconnecting") return <Spinner />;
  if (state === "finished" || state === "pageClosed" || state === "closed")
    return (
      <Globe
        aria-hidden
        className="size-3.5 shrink-0 text-[var(--color-text-dim)]"
      />
    );
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        state === "browsing" &&
          "animate-pulse bg-[var(--color-success)] motion-reduce:animate-none",
        state === "inControl" && "bg-[var(--color-success)]",
        state === "needsYou" && "bg-[var(--color-attention)]",
      )}
    />
  );
}

const CLOSE_GLYPH = "✕";

function closedMessage(reason: ClosedReason): string {
  switch (reason) {
    case "unauthorized":
      return t("viewersCoBrowseSessionExpired");
    case "billing":
      return t("viewersCoBrowseBillingRequired");
    case "authz":
      return t("viewersCoBrowseNoAccess");
    case "lost":
      return t("viewersCoBrowseLost");
    case "unavailable":
      return t("viewersCoBrowseUnavailable");
    default:
      return t("viewersCoBrowseEnded");
  }
}

function Spinner() {
  return (
    <span
      aria-hidden
      className="size-3.5 shrink-0 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-text-dim)]"
    />
  );
}

function coarsePointer(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}
