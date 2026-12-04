import type { ReactNode } from "react";
import { t } from "@/i18n";
import {
  AppWindow,
  Download,
  Globe,
  Logs,
  SquareTerminal,
  X,
} from "lucide-react";
import { useDrag } from "react-dnd";
import * as ContextMenu from "@radix-ui/react-context-menu";

import { cn } from "@/lib/utils";
import type { ViewerFocus } from "@/lib/viewerFocus";
import type { FileNode } from "@/types";

import { ARBORIST_NODE_TYPE, type ArboristDragItem } from "./dndTypes";
import { FileTypeIcon } from "./fileIcons";
import { MenuContent, MenuItem } from "./ExplorerRowMenu";
import CoBrowseViewer from "./viewers/CoBrowseViewer";
import EmptyViewer from "./viewers/EmptyViewer";
import { pickViewer } from "./viewers/pickViewer";

interface ViewerTabsProps {
  openFiles: FileNode[];
  activePath: string | null;
  onActivate: (file: FileNode) => void;
  onClose: (file: FileNode) => void;
  onCloseOthers: (file: FileNode) => void;
  onCloseToRight: (file: FileNode) => void;
  onCloseAll: () => void;
  onDownload: (file: FileNode) => void;
  coBrowse?: {
    chatId: string;
    accessToken: string | null;
    canDrive: boolean;
    live: boolean;
    onHide?: () => void;
    onEnd?: () => void;
  } | null;
  focus: ViewerFocus;
  onFocusCoBrowse: () => void;
  /** A tenant app shown in the viewer, or null when none is open. */
  app?: { label: string; view: ReactNode } | null;
  onFocusApp?: () => void;
  onCloseApp?: () => void;
  /** The log, or null when it is closed. */
  log?: ReactNode | null;
  onFocusLog: () => void;
  onCloseLog: () => void;
  /**
   * Open terminals, in tab order. Each stays mounted while another tab is
   * shown, so switching tabs keeps its shell.
   */
  terminals?: { id: string; label: string; view: ReactNode }[];
  activeTerminal?: string | null;
  onFocusTerminal?: (id: string) => void;
  onCloseTerminal?: (id: string) => void;
  /** Layout controls at the end of the tab strip. */
  actions?: ReactNode;
}

export default function ViewerTabs({
  openFiles,
  activePath,
  onActivate,
  onClose,
  onCloseOthers,
  onCloseToRight,
  onCloseAll,
  onDownload,
  coBrowse = null,
  focus,
  onFocusCoBrowse,
  app = null,
  onFocusApp,
  onCloseApp,
  log = null,
  onFocusLog,
  onCloseLog,
  terminals = [],
  activeTerminal = null,
  onFocusTerminal,
  onCloseTerminal,
  actions,
}: ViewerTabsProps) {
  const active = openFiles.find((f) => f.path === activePath) ?? null;

  const coBrowseFocused = coBrowse != null && focus === "browser";
  const appFocused = app != null && focus === "app";
  const logFocused = log != null && focus === "log";
  const shownTerminal =
    focus === "terminal"
      ? (terminals.find((term) => term.id === activeTerminal) ?? null)
      : null;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {}
      <div
        dir="ltr"
        className="flex h-12 shrink-0 items-center gap-0 overflow-x-auto overflow-y-hidden border-b border-[var(--color-border)] bg-[var(--color-background)]"
      >
        {coBrowse != null && (
          <button
            onClick={onFocusCoBrowse}
            className={cn(
              "relative flex h-full shrink-0 items-center gap-1.5 px-3 text-xs transition-colors",
              coBrowseFocused
                ? "text-[var(--color-text)]"
                : "text-[var(--color-text-dim)] hover:text-[var(--color-text)]",
            )}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{t("browser")}</span>
            {coBrowseFocused && <ActiveTabUnderline />}
          </button>
        )}
        {app != null && (
          <div
            role="button"
            tabIndex={0}
            data-testid="app-tab"
            onClick={onFocusApp}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") onFocusApp?.();
            }}
            className={cn(
              "relative flex h-full shrink-0 cursor-pointer items-center gap-1.5 px-3 text-xs transition-colors",
              appFocused
                ? "text-[var(--color-text)]"
                : "text-[var(--color-text-dim)] hover:text-[var(--color-text)]",
            )}
          >
            <AppWindow className="h-3.5 w-3.5" />
            <span dir="ltr" className="max-w-[180px] truncate font-mono">
              {app.label}
            </span>
            <button
              type="button"
              data-testid="app-tab-close"
              className="rounded p-1.5 text-[var(--color-text-dim)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
              onClick={(e) => {
                e.stopPropagation();
                onCloseApp?.();
              }}
              aria-label={t("appsCloseViewer")}
            >
              <X className="h-3 w-3" />
            </button>
            {appFocused && <ActiveTabUnderline />}
          </div>
        )}
        {log != null && (
          <div
            role="button"
            tabIndex={0}
            data-testid="log-tab"
            onClick={onFocusLog}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") onFocusLog();
            }}
            className={cn(
              "relative flex h-full shrink-0 cursor-pointer items-center gap-1.5 px-3 text-xs transition-colors",
              logFocused
                ? "text-[var(--color-text)]"
                : "text-[var(--color-text-dim)] hover:text-[var(--color-text)]",
            )}
          >
            <Logs className="h-3.5 w-3.5" />
            <span>{t("log")}</span>
            <button
              type="button"
              data-testid="log-tab-close"
              className="rounded p-1.5 text-[var(--color-text-dim)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
              onClick={(e) => {
                e.stopPropagation();
                onCloseLog();
              }}
              aria-label={t("closeLog")}
            >
              <X className="h-3 w-3" />
            </button>
            {logFocused && <ActiveTabUnderline />}
          </div>
        )}
        {terminals.map((term) => {
          const focused = shownTerminal?.id === term.id;
          return (
            <div
              key={term.id}
              role="button"
              tabIndex={0}
              data-testid="terminal-tab"
              onClick={() => onFocusTerminal?.(term.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ")
                  onFocusTerminal?.(term.id);
              }}
              className={cn(
                "relative flex h-full shrink-0 cursor-pointer items-center gap-1.5 px-3 text-xs transition-colors",
                focused
                  ? "text-[var(--color-text)]"
                  : "text-[var(--color-text-dim)] hover:text-[var(--color-text)]",
              )}
            >
              <SquareTerminal className="h-3.5 w-3.5" />
              <span>{term.label}</span>
              <button
                type="button"
                data-testid="terminal-tab-close"
                className="rounded p-1.5 text-[var(--color-text-dim)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTerminal?.(term.id);
                }}
                aria-label={t("closeTerminal")}
              >
                <X className="h-3 w-3" />
              </button>
              {focused && <ActiveTabUnderline />}
            </div>
          );
        })}
        {openFiles.length === 0 &&
        coBrowse == null &&
        app == null &&
        log == null &&
        terminals.length === 0 ? (
          <span className="px-3 text-caption font-medium uppercase tracking-wider text-[var(--color-text-dim)]">
            {t("shellViewer")}
          </span>
        ) : (
          openFiles.map((file, i) => (
            <ViewerTab
              key={file.path}
              file={file}
              isActive={focus === "file" && file.path === activePath}
              canCloseOthers={openFiles.length > 1}
              canCloseToRight={i < openFiles.length - 1}
              onActivate={onActivate}
              onClose={onClose}
              onCloseOthers={onCloseOthers}
              onCloseToRight={onCloseToRight}
              onCloseAll={onCloseAll}
              onDownload={onDownload}
            />
          ))
        )}
        {actions && (
          <div className="sticky end-0 ms-auto flex h-full shrink-0 items-center gap-0.5 bg-[var(--color-background)] px-1.5">
            {actions}
          </div>
        )}
      </div>

      {terminals.map((term) => (
        <div
          key={term.id}
          className={cn(
            "flex-1 overflow-hidden",
            shownTerminal?.id !== term.id && "hidden",
          )}
        >
          {term.view}
        </div>
      ))}
      {app != null && (
        <div className={cn("flex-1 overflow-hidden", !appFocused && "hidden")}>
          {app.view}
        </div>
      )}
      {shownTerminal || appFocused ? null : logFocused ? (
        <div className="flex-1 overflow-hidden">{log}</div>
      ) : coBrowseFocused ? (
        <div className="flex-1 overflow-hidden">
          <CoBrowseViewer
            chatId={coBrowse.chatId}
            accessToken={coBrowse.accessToken}
            canDrive={coBrowse.canDrive}
            live={coBrowse.live}
            onHide={coBrowse.onHide}
            onEnd={coBrowse.onEnd}
          />
        </div>
      ) : active != null ? (
        <div className="flex-1 overflow-hidden">{pickViewer(active)}</div>
      ) : (
        <div className="flex-1 overflow-hidden">
          <EmptyViewer />
        </div>
      )}
    </div>
  );
}

function ViewerTab({
  file,
  isActive,
  canCloseOthers,
  canCloseToRight,
  onActivate,
  onClose,
  onCloseOthers,
  onCloseToRight,
  onCloseAll,
  onDownload,
}: {
  file: FileNode;
  isActive: boolean;
  canCloseOthers: boolean;
  canCloseToRight: boolean;
  onActivate: (file: FileNode) => void;
  onClose: (file: FileNode) => void;
  onCloseOthers: (file: FileNode) => void;
  onCloseToRight: (file: FileNode) => void;
  onCloseAll: () => void;
  onDownload: (file: FileNode) => void;
}) {
  const arbId = `file:${file.path}`;
  const [{ isDragging }, dragRef] = useDrag<
    ArboristDragItem,
    void,
    { isDragging: boolean }
  >(
    () => ({
      type: ARBORIST_NODE_TYPE,
      item: { id: arbId, dragIds: [arbId] },
      collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    }),
    [arbId],
  );

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>
        <div
          ref={dragRef as unknown as React.Ref<HTMLDivElement>}
          className={cn(
            "group relative flex h-full shrink-0 cursor-grab items-center gap-1.5 px-3 text-xs transition-colors active:cursor-grabbing",
            isActive
              ? "text-[var(--color-text)]"
              : "text-[var(--color-text-dim)] hover:text-[var(--color-text)]",
            isDragging && "opacity-50",
          )}
        >
          <button
            type="button"
            onClick={() => onActivate(file)}
            className="flex min-w-0 cursor-[inherit] items-center gap-1.5 after:absolute after:inset-0"
          >
            <FileTypeIcon name={file.name} className="h-3.5 w-3.5 shrink-0" />
            <span dir="auto" className="max-w-[180px] truncate">
              {file.name}
            </span>
          </button>
          {isActive && <ActiveTabUnderline />}
          {isActive && (
            <button
              type="button"
              className="relative z-[1] cursor-pointer rounded p-1.5 text-[var(--color-text-dim)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
              onClick={() => onDownload(file)}
              aria-label={t("downloadFile")}
              title={t("downloadFile")}
            >
              <Download className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            className="relative z-[1] cursor-pointer rounded p-1.5 text-[var(--color-text-dim)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
            onClick={() => onClose(file)}
            aria-label={t("closeTab")}
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <MenuContent>
          <MenuItem onSelect={() => onClose(file)}>{t("shellClose")}</MenuItem>
          {canCloseOthers && (
            <MenuItem onSelect={() => onCloseOthers(file)}>
              {t("shellCloseOthers")}
            </MenuItem>
          )}
          {canCloseToRight && (
            <MenuItem onSelect={() => onCloseToRight(file)}>
              {t("shellCloseToRight")}
            </MenuItem>
          )}
          <MenuItem onSelect={onCloseAll}>{t("shellCloseAll")}</MenuItem>
          <MenuItem onSelect={() => onDownload(file)}>
            {t("downloadFile")}
          </MenuItem>
        </MenuContent>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}

function ActiveTabUnderline() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[var(--color-accent)]"
    />
  );
}
