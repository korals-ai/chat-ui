import { useEffect, useRef, useState, type ReactNode } from "react";
import { t } from "@/i18n";
import {
  AppWindow,
  CalendarClock,
  SquareTerminal,
  ChevronDown,
  ChevronRight,
  FilePlus,
  FolderPlus,
  Laptop,
  PanelLeftClose,
  Plug,
  Search,
  Shield,
  Upload,
  LayoutGrid,
  ListTree,
  Monitor,
  type LucideIcon,
} from "lucide-react";
import {
  Panel,
  PanelGroup,
  type ImperativePanelHandle,
} from "react-resizable-panels";

import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/Button";
import { ResizableHandle } from "@/components/ui/Resizable";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";
import type { Chat, FileNode } from "@/types";
import { hasBrandMark } from "@/lib/brandMark";
import { useExplorerView, type ExplorerView } from "@/lib/explorerView";
import { product } from "@/lib/runtimeConfig";
import { useIsMobile } from "@/lib/useIsMobile";
import { cn } from "@/lib/utils";

import {
  NewChatButton,
  SIDEBAR_LABEL_CLASS,
  SIDEBAR_ROW_ACTIVE_CLASS,
  SIDEBAR_ROW_CLASS,
  SIDEBAR_ROW_ICON_CLASS,
} from "./ChatListActions";
import ChatListPane from "./ChatListPane";
import { LayoutButton } from "./LayoutControls";
import Explorer, { type ExplorerAction, type ExplorerHandle } from "./Explorer";

// The chats' share of the sidebar below its fixed rows when the files are
// open: a third, so a short chat list leaves no gap above the files.
const CHATS_DEFAULT_SIZE = 32;

// One sidebar, desktop and phone: the chats block on top, the files below
// it in a section the user can resize or fold.
export function Sidebar({
  showBrand,
  filesSectionOpen,
  activeChatId,
  activePath,
  revealSeq,
  shakeSeq,
  openPaths,
  ready,
  requireAuth,
  onNewChat,
  scheduledActive,
  onOpenScheduled,
  appsActive,
  onOpenApps,
  advancedOpen,
  onAdvancedToggle,
  permissionsActive,
  onOpenPermissions,
  connectionsActive,
  onOpenConnections,
  onOpenTerminal,
  cliActive,
  onOpenCli,
  onOpenFile,
  onSelectChat,
  onRenameChat,
  onOpenSearch,
  onFilesSectionToggle,
  onCloseSidebar,
  pendingExplorerAction,
  onPendingExplorerActionConsumed,
}: {
  /** The provider's mark and name head the sidebar; false when an install
   * banner already carries them. */
  showBrand: boolean;
  filesSectionOpen: boolean;
  activeChatId: string | null;
  activePath: string | null;
  revealSeq: number;
  shakeSeq: number;
  openPaths: ReadonlySet<string>;
  ready: boolean;
  requireAuth: () => boolean;
  onNewChat: (msg?: string) => void;
  scheduledActive: boolean;
  onOpenScheduled: () => void;
  appsActive: boolean;
  onOpenApps: () => void;
  /** The Advanced group: permissions, connections, terminal, command line. */
  advancedOpen: boolean;
  onAdvancedToggle: () => void;
  permissionsActive: boolean;
  onOpenPermissions: () => void;
  connectionsActive: boolean;
  onOpenConnections: () => void;
  /** Opens a terminal tab; null when the workspace is not known yet. */
  onOpenTerminal: (() => void) | null;
  cliActive: boolean;
  onOpenCli: () => void;
  onOpenFile: (file: FileNode) => void;
  onSelectChat: (id: string | null) => void;
  onRenameChat: (chat: Chat) => void;
  onOpenSearch: () => void;
  onFilesSectionToggle: () => void;
  onCloseSidebar: () => void;
  pendingExplorerAction: ExplorerAction | null;
  onPendingExplorerActionConsumed: () => void;
}) {
  const explorerRef = useRef<ExplorerHandle>(null);

  // The Files panel folds to its header (react-resizable-panels'
  // collapsible panel). The section's open state leads: a click on the
  // header's chevron or a file action that opens it moves the panel, and a
  // drag that folds or unfolds the panel moves the state. The panel mounts
  // in the state's shape (defaultSize); it only moves on a later change,
  // once the group has laid it out.
  const filesPanelRef = useRef<ImperativePanelHandle>(null);
  const shownFilesOpen = useRef(filesSectionOpen);
  const [mountedFilesOpen] = useState(filesSectionOpen);
  useEffect(() => {
    if (shownFilesOpen.current === filesSectionOpen) return;
    shownFilesOpen.current = filesSectionOpen;
    const panel = filesPanelRef.current;
    if (!panel) return;
    if (filesSectionOpen && panel.isCollapsed()) panel.expand();
    if (!filesSectionOpen && !panel.isCollapsed()) panel.collapse();
  }, [filesSectionOpen]);

  useEffect(() => {
    if (!pendingExplorerAction) return;
    const explorer = explorerRef.current;
    if (!explorer) return;
    if (pendingExplorerAction === "newFile") explorer.createFile();
    else if (pendingExplorerAction === "newFolder") explorer.createFolder();
    else if (pendingExplorerAction === "upload") explorer.pickFiles();
    onPendingExplorerActionConsumed();
  }, [pendingExplorerAction, onPendingExplorerActionConsumed]);

  const [queuedFileAction, setQueuedFileAction] =
    useState<ExplorerAction | null>(null);
  useEffect(() => {
    if (!queuedFileAction || !filesSectionOpen) return;
    const explorer = explorerRef.current;
    if (!explorer) return;
    if (queuedFileAction === "newFile") explorer.createFile();
    else if (queuedFileAction === "newFolder") explorer.createFolder();
    else explorer.pickFiles();
    setQueuedFileAction(null);
  }, [queuedFileAction, filesSectionOpen]);

  const onFileAction = (action: ExplorerAction) => {
    if (!requireAuth()) return;
    if (!filesSectionOpen) {
      setQueuedFileAction(action);
      onFilesSectionToggle();
      return;
    }
    const explorer = explorerRef.current;
    if (!explorer) return;
    if (action === "newFile") explorer.createFile();
    else if (action === "newFolder") explorer.createFolder();
    else explorer.pickFiles();
  };

  const chatsContent = (
    <div className="pt-1">
      <ChatListPane
        section="chats"
        activeChatId={activeChatId}
        onSelectChat={onSelectChat}
        onRenameChat={onRenameChat}
        enabled={ready}
      />
    </div>
  );

  const isMobile = useIsMobile();
  const explorerView = useExplorerView((s) => s.view);
  const setExplorerView = useExplorerView((s) => s.setView);
  const filesContent = filesSectionOpen ? (
    <>
      <div className="min-h-0 flex-1">
        <Explorer
          ref={explorerRef}
          activePath={activePath}
          revealSeq={revealSeq}
          shakeSeq={shakeSeq}
          openPaths={openPaths}
          onOpen={onOpenFile}
          headerless
          enabled={ready}
          requireAuth={requireAuth}
        />
      </div>
    </>
  ) : null;

  const chooseView = (view: ExplorerView) => {
    if (view === "desktop" && !requireAuth()) return;
    setExplorerView(view);
  };
  const viewChoices: { view: ExplorerView; label: string; icon: ReactNode }[] =
    [
      {
        view: "tree",
        label: t("showAsTree"),
        icon: <ListTree className="h-3.5 w-3.5" />,
      },
      {
        view: "icons",
        label: t("showAsIcons"),
        icon: <LayoutGrid className="h-3.5 w-3.5" />,
      },
      ...(isMobile
        ? []
        : [
            {
              view: "desktop" as const,
              label: t("openDesktop"),
              icon: <Monitor className="h-3.5 w-3.5" />,
            },
          ]),
    ];
  const shownView =
    isMobile && explorerView === "desktop" ? "icons" : explorerView;

  const filesHeader = (
    <SectionHeader
      label={t("files")}
      open={filesSectionOpen}
      onToggle={onFilesSectionToggle}
      actions={
        <>
          <div
            role="group"
            aria-label={t("files")}
            className="me-1 flex gap-px rounded-lg bg-[var(--color-soft)] p-0.5"
          >
            {viewChoices.map((choice) => (
              <Tooltip key={choice.view}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={choice.label}
                    aria-pressed={shownView === choice.view}
                    onClick={() => chooseView(choice.view)}
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-md text-[var(--color-text-dim)] transition-colors hover:text-[var(--color-text)] pointer-coarse:size-[44px]",
                      shownView === choice.view &&
                        "bg-[var(--color-background)] text-[var(--color-text)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]",
                    )}
                  >
                    {choice.icon}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{choice.label}</TooltipContent>
              </Tooltip>
            ))}
          </div>
          <HeaderIconButton
            label={t("newFile")}
            onClick={() => onFileAction("newFile")}
          >
            <FilePlus className="h-4 w-4" />
          </HeaderIconButton>
          <HeaderIconButton
            label={t("newFolder")}
            onClick={() => onFileAction("newFolder")}
          >
            <FolderPlus className="h-4 w-4" />
          </HeaderIconButton>
          <HeaderIconButton
            label={t("uploadFiles")}
            onClick={() => onFileAction("upload")}
          >
            <Upload className="h-4 w-4" />
          </HeaderIconButton>
        </>
      }
    />
  );

  return (
    <div className="flex h-full w-full shrink-0 flex-col overflow-hidden bg-[var(--color-surface)]">
      <div className="flex shrink-0 flex-col gap-px px-2 pt-2 pb-1">
        {/* shadcn Sidebar's SidebarHeader: the brand at the start, the
            sidebar's own actions at the end. */}
        <div
          data-testid="sidebar-header"
          className="flex items-center justify-end gap-0.5"
        >
          {showBrand && hasBrandMark() && (
            <span
              data-testid="sidebar-brand"
              className="flex min-w-0 flex-1 items-center gap-2 ps-1.5"
            >
              <BrandMark size={22} className="self-center" />
              <span
                dir="auto"
                className="truncate text-sm font-medium text-[var(--color-text)]"
              >
                {product().name}
              </span>
            </span>
          )}
          <LayoutButton label={t("searchChats")} onClick={onOpenSearch}>
            <Search />
          </LayoutButton>
          <LayoutButton label={t("closeSidebar")} onClick={onCloseSidebar}>
            <PanelLeftClose className="ui-flip-rtl" />
          </LayoutButton>
        </div>
        <div className="mt-1 mb-1.5">
          <NewChatButton
            testId="sidebar-new-chat"
            onClick={() => onNewChat()}
          />
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* Folded, the Files header sits under the chats, and a drag on
            the handle unfolds it again. */}
        <PanelGroup
          direction="vertical"
          className="min-h-0 flex-1"
          autoSaveId="ui-sidebar"
        >
          <Panel
            id="chats"
            order={1}
            defaultSize={mountedFilesOpen ? CHATS_DEFAULT_SIZE : 100}
            minSize={0}
            className="flex flex-col"
          >
            {/* The nav rows scroll with the chats, so Files can grow over
                them, up to just under New chat. */}
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              <div className="flex shrink-0 flex-col gap-px px-2">
                <NavRow
                  testId="sidebar-scheduled"
                  icon={CalendarClock}
                  label={t("scheduled")}
                  active={scheduledActive}
                  onClick={onOpenScheduled}
                />
                <NavRow
                  testId="sidebar-apps"
                  icon={AppWindow}
                  label={t("apps")}
                  active={appsActive}
                  onClick={onOpenApps}
                />
                <GroupToggle
                  testId="sidebar-advanced"
                  label={t("advanced")}
                  open={advancedOpen}
                  onToggle={onAdvancedToggle}
                />
                {advancedOpen && (
                  <>
                    <NavRow
                      testId="sidebar-permissions"
                      icon={Shield}
                      label={t("permissions")}
                      active={permissionsActive}
                      onClick={onOpenPermissions}
                    />
                    <NavRow
                      testId="sidebar-connections"
                      icon={Plug}
                      label={t("connections")}
                      active={connectionsActive}
                      onClick={onOpenConnections}
                    />
                    {onOpenTerminal && (
                      <NavRow
                        testId="sidebar-terminal"
                        icon={SquareTerminal}
                        label={t("terminal")}
                        title={t("openTerminal")}
                        onClick={onOpenTerminal}
                      />
                    )}
                    <NavRow
                      testId="sidebar-cli"
                      icon={Laptop}
                      label={t("commandLine")}
                      active={cliActive}
                      onClick={onOpenCli}
                    />
                  </>
                )}
                <ChatListPane
                  section="schedule-runs"
                  activeChatId={activeChatId}
                  onSelectChat={onSelectChat}
                  onRenameChat={onRenameChat}
                  enabled={ready}
                />
              </div>
              <h2
                className={cn(SIDEBAR_LABEL_CLASS, "shrink-0 px-[18px] pt-3")}
              >
                {t("chats")}
              </h2>
              {chatsContent}
            </div>
          </Panel>
          <ResizableHandle
            withHandle
            aria-label={t("resizeChatsAndFiles")}
            data-testid="sidebar-files-handle"
            className="mx-3 w-auto data-[panel-group-direction=vertical]:w-auto"
          />
          <Panel
            id="files"
            order={2}
            ref={filesPanelRef}
            defaultSize={mountedFilesOpen ? 100 - CHATS_DEFAULT_SIZE : 0}
            minSize={20}
            maxSize={100}
            collapsible
            collapsedSize={0}
            onCollapse={() => {
              shownFilesOpen.current = false;
              if (filesSectionOpen) onFilesSectionToggle();
            }}
            onExpand={() => {
              shownFilesOpen.current = true;
              if (!filesSectionOpen) onFilesSectionToggle();
            }}
            className="flex flex-col"
          >
            {filesSectionOpen && filesHeader}
            {filesContent}
          </Panel>
        </PanelGroup>
        {!filesSectionOpen && filesHeader}
      </div>
    </div>
  );
}

function NavRow({
  testId,
  icon: Icon,
  label,
  title,
  active = false,
  onClick,
}: {
  testId: string;
  icon: LucideIcon;
  label: string;
  title?: string;
  /** A page row marks the page it shows; an action row (the terminal) never does. */
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      title={title}
      aria-current={active ? "page" : undefined}
      className={cn(SIDEBAR_ROW_CLASS, active && SIDEBAR_ROW_ACTIVE_CLASS)}
    >
      <Icon className={SIDEBAR_ROW_ICON_CLASS} aria-hidden />
      <span className="flex-1 text-start">{label}</span>
    </button>
  );
}

// The label that folds a group of rows, set like the Chats and Files labels.
function GroupToggle({
  testId,
  label,
  open,
  onToggle,
}: {
  testId: string;
  label: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-expanded={open}
      onClick={onToggle}
      className={cn(
        "group/section flex w-full items-center gap-1 pointer-coarse:min-h-[44px] hover:text-[var(--color-text)]",
        SIDEBAR_LABEL_CLASS,
        "pt-3",
      )}
    >
      <span>{label}</span>
      {open ? (
        <ChevronDown className="h-3 w-3 opacity-0 transition-opacity group-hover/section:opacity-100 group-focus-visible/section:opacity-100" />
      ) : (
        <ChevronRight className="ui-flip-rtl h-3 w-3" />
      )}
    </button>
  );
}

function SectionHeader({
  label,
  open,
  onToggle,
  actions,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  actions?: ReactNode;
}) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-1 px-2 pt-2 pb-1">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn(
          "group/section flex flex-1 items-center gap-1 hover:text-[var(--color-text)]",
          SIDEBAR_LABEL_CLASS,
          "pt-1",
        )}
      >
        <span>{label}</span>
        {open ? (
          <ChevronDown className="h-3 w-3" aria-hidden />
        ) : (
          <ChevronRight className="ui-flip-rtl h-3 w-3" aria-hidden />
        )}
      </button>
      {actions && <div className="flex items-center gap-0.5">{actions}</div>}
    </div>
  );
}

function HeaderIconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          aria-label={label}
          className="h-7 w-7 text-[var(--color-text-dim)] hover:text-[var(--color-text)] pointer-coarse:size-[44px]"
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
