import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  AppWindow,
  CalendarClock,
  Laptop,
  LogOut,
  MessagesSquare,
  Plug,
  Shield,
  X,
} from "lucide-react";
import { Rnd } from "react-rnd";

import { t } from "@/i18n";

import { WallpaperBrandBar } from "./WallpaperBrandBar";

type WindowId = "assistant" | "viewer";

// Room the icon column keeps on the left, and the dock keeps at the bottom.
const ICON_COLUMN_PX = 208;
const DOCK_PX = 84;
const GAP_PX = 12;

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function startingRects(width: number, height: number) {
  const assistantWidth = Math.min(640, Math.max(480, width * 0.42));
  const windowHeight = Math.max(240, height - 2 * GAP_PX);
  const assistant: Rect = {
    x: Math.max(0, width - assistantWidth - GAP_PX),
    y: GAP_PX,
    width: assistantWidth,
    height: windowHeight,
  };
  const viewerX = ICON_COLUMN_PX + GAP_PX;
  const viewer: Rect = {
    x: viewerX,
    y: GAP_PX,
    width: Math.max(360, assistant.x - viewerX - GAP_PX),
    height: windowHeight,
  };
  return { assistant, viewer };
}

// The whole window as a computer: the files as icons on a wallpaper, the
// assistant and the open files as windows over it, and a dock.
export function Desktop({
  icons,
  chatList,
  chatSurface,
  chatKey,
  viewer,
  viewerTitle,
  viewerKey,
  onCloseViewer,
  accountControls,
  onOpenScheduled,
  onOpenApps,
  onOpenPermissions,
  onOpenConnections,
  onOpenCli,
  onExit,
}: {
  icons: ReactNode;
  chatList: ReactNode;
  chatSurface: ReactNode;
  /** Changes when another chat (or page) is opened: shows the Assistant. */
  chatKey: string;
  viewer: ReactNode | null;
  viewerTitle: string;
  /** Changes when another file is opened: brings the viewer to the front. */
  viewerKey: string | null;
  onCloseViewer: () => void;
  accountControls: ReactNode | null;
  onOpenScheduled: () => void;
  onOpenApps: () => void;
  onOpenPermissions: () => void;
  onOpenConnections: () => void;
  onOpenCli: () => void;
  onExit: () => void;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<{
    assistant: Rect;
    viewer: Rect;
  } | null>(null);
  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const width = layer.clientWidth || window.innerWidth;
    const height = layer.clientHeight || window.innerHeight - DOCK_PX;
    setRects(startingRects(width, height));
  }, []);

  const [assistantOpen, setAssistantOpen] = useState(true);
  const [front, setFront] = useState<WindowId>("assistant");
  const [seenChatKey, setSeenChatKey] = useState(chatKey);
  if (chatKey !== seenChatKey) {
    setSeenChatKey(chatKey);
    setAssistantOpen(true);
    setFront("assistant");
  }
  const [seenViewerKey, setSeenViewerKey] = useState(viewerKey);
  if (viewerKey !== seenViewerKey) {
    setSeenViewerKey(viewerKey);
    if (viewerKey !== null) setFront("viewer");
  }

  const showAssistant = () => {
    setAssistantOpen(true);
    setFront("assistant");
  };

  return (
    <div data-testid="desktop" className="relative flex h-full flex-col">
      <div className="ui-wallpaper absolute inset-0 flex flex-col">
        <WallpaperBrandBar>
          {accountControls}
          <button
            type="button"
            data-testid="desktop-exit"
            onClick={onExit}
            className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-wallpaper-ink)]/40 px-3 text-sm font-medium hover:bg-[var(--color-soft)]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden />
            {t("exitDesktop")}
          </button>
        </WallpaperBrandBar>
        <div
          className="min-h-0 flex-1 pt-3"
          style={{ width: ICON_COLUMN_PX, paddingBottom: DOCK_PX }}
        >
          {icons}
        </div>
      </div>

      <div
        ref={layerRef}
        className="pointer-events-none absolute inset-x-0 top-12"
        style={{ bottom: DOCK_PX }}
      >
        {rects && assistantOpen && (
          <DesktopWindow
            id="assistant"
            title={t("desktopAssistant")}
            rect={rects.assistant}
            minWidth={520}
            front={front === "assistant"}
            onFocus={() => setFront("assistant")}
            onClose={() => setAssistantOpen(false)}
          >
            <div className="flex h-full">
              <div className="flex w-64 shrink-0 flex-col border-e border-[var(--color-border)] bg-[var(--color-surface)]">
                {chatList}
              </div>
              <div className="min-w-0 flex-1">{chatSurface}</div>
            </div>
          </DesktopWindow>
        )}
        {rects && viewer && (
          <DesktopWindow
            id="viewer"
            title={viewerTitle}
            rect={rects.viewer}
            minWidth={360}
            front={front === "viewer"}
            onFocus={() => setFront("viewer")}
            onClose={onCloseViewer}
          >
            <div className="flex h-full flex-col">{viewer}</div>
          </DesktopWindow>
        )}
      </div>

      <nav
        aria-label={t("dock")}
        className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-2xl bg-white/15 p-2 backdrop-blur"
      >
        <DockButton
          label={t("desktopAssistant")}
          testId="dock-assistant"
          onClick={showAssistant}
        >
          <MessagesSquare />
        </DockButton>
        <DockButton
          label={t("scheduled")}
          testId="dock-scheduled"
          onClick={() => {
            onOpenScheduled();
            showAssistant();
          }}
        >
          <CalendarClock />
        </DockButton>
        <DockButton
          label={t("apps")}
          testId="dock-apps"
          onClick={() => {
            onOpenApps();
            showAssistant();
          }}
        >
          <AppWindow />
        </DockButton>
        <DockButton
          label={t("permissions")}
          testId="dock-permissions"
          onClick={() => {
            onOpenPermissions();
            showAssistant();
          }}
        >
          <Shield />
        </DockButton>
        <DockButton
          label={t("connections")}
          testId="dock-connections"
          onClick={() => {
            onOpenConnections();
            showAssistant();
          }}
        >
          <Plug />
        </DockButton>
        <DockButton
          label={t("commandLine")}
          testId="dock-cli"
          onClick={() => {
            onOpenCli();
            showAssistant();
          }}
        >
          <Laptop />
        </DockButton>
      </nav>
    </div>
  );
}

function DesktopWindow({
  id,
  title,
  rect,
  minWidth,
  front,
  onFocus,
  onClose,
  children,
}: {
  id: WindowId;
  title: string;
  rect: Rect;
  minWidth: number;
  front: boolean;
  onFocus: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Rnd
      default={rect}
      bounds="parent"
      minWidth={minWidth}
      minHeight={240}
      dragHandleClassName="desktop-window-titlebar"
      cancel=".desktop-window-close"
      onMouseDown={onFocus}
      className="pointer-events-auto"
      style={{ zIndex: front ? 2 : 1 }}
    >
      <section
        data-testid={`desktop-window-${id}`}
        aria-label={title}
        className="flex h-full flex-col overflow-hidden rounded-xl bg-[var(--color-background)] text-[var(--color-text)] shadow-2xl ring-1 ring-black/10"
      >
        <header className="desktop-window-titlebar flex h-9 shrink-0 cursor-move items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] ps-3.5 pe-1.5 select-none">
          <span dir="auto" className="truncate text-[13px] font-medium">
            {title}
          </span>
          <button
            type="button"
            aria-label={t("closeWindow")}
            onClick={onClose}
            className="desktop-window-close flex h-7 w-7 items-center justify-center rounded-md text-[var(--color-text-dim)] hover:bg-[var(--color-soft)] hover:text-[var(--color-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="min-h-0 flex-1">{children}</div>
      </section>
    </Rnd>
  );
}

function DockButton({
  label,
  testId,
  onClick,
  children,
}: {
  label: string;
  testId: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      data-testid={testId}
      onClick={onClick}
      className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-background)] text-[var(--color-primary)] shadow transition-transform hover:-translate-y-0.5 [&_svg]:h-6 [&_svg]:w-6"
    >
      {children}
    </button>
  );
}
