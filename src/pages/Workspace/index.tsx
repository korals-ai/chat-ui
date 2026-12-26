import { lazy, useCallback, useEffect, useState } from "react";
import { withBase } from "@/lib/basePath";
import { downloadFile } from "@/lib/downloadFile";
import { t, uiDir, type MessageKey } from "@/i18n";
import { Maximize2, Menu, Minimize2, PanelRightClose } from "lucide-react";
import { useAuth } from "react-oidc-context";
import { useNavigate } from "react-router-dom";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { basenameOf } from "@/lib/chatInsert";
import { cachedFolder, folderOf } from "@/lib/workspaceFolders";
import { logger } from "@/lib/log";
import { subscribeOpenFile } from "@/lib/openFileBus";
import { subscribeOpenApp, type ViewedApp } from "@/lib/appEmbed";
import { hydrateFromSession } from "@/lib/chatSessionPool";
import { prefetchOnIdle } from "@/lib/prefetch";
import { IdlePresenceController } from "@/components/IdlePresenceController";
import { bannerLinks } from "@/lib/brandTheme";
import { runtimeConfig } from "@/lib/runtimeConfig";
import { saveLandingDraft } from "@/lib/composerDrafts";

import { useIsMobile } from "@/lib/useIsMobile";
import { useExplorerView } from "@/lib/explorerView";
import { Button } from "@/components/ui/Button";
import type { Chat, FileNode } from "@/types";

import { useAuthActions } from "@/auth/authActions";
import { freshAccessToken } from "@/auth/freshToken";
import { isSessionRestorePending } from "@/auth/sessionRestore";
import { useApiClient, type ApiError } from "@/auth/apiClient";
import { isRenewError } from "@/auth/renewError";
import { framedByAnotherSite } from "@/auth/signInTab";
import { SessionExpiredBanner } from "@/auth/SessionExpiredBanner";
import type { MeResponse } from "@/auth/types";
import { useSendBlocked } from "@/auth/useMe";
import UserMenu from "@/auth/UserMenu";

import { AccountSetupDialogs } from "./AccountSetupDialogs";
import { AppBanner } from "./AppBanner";
import { BrowserReopenPill } from "./BrowserReopenPill";
import { NewChatButton, SearchChatsButton } from "./ChatListActions";
import ChatListPane from "./ChatListPane";
import ChatPane from "./ChatPane";
import { CollapsedChatBar } from "./CollapsedChatBar";
import { Desktop } from "./Desktop";
import Explorer, { type ExplorerAction } from "./Explorer";
import { LayoutButton, ResizeGrip, WIDE_LAYOUT_PX } from "./LayoutControls";
import ChatSearchDialog from "./ChatSearchDialog";
import { EmptyChatState } from "./EmptyChatState";
import { PendingUserBubble } from "@/components/assistant-ui/PendingUserBubble";
import FirstShareNoticeModal from "./FirstShareNoticeModal";
import { MobileChatSheet } from "./MobileChatSheet";
import { MobileViewBar } from "./MobileViewBar";
import { Overlay } from "./Overlay";
import RenameChatDialog from "./RenameChatDialog";
import { Sidebar } from "./Sidebar";
import { SidebarRail } from "./SidebarRail";
import { useAdvancedSection } from "./useAdvancedSection";
import { useAuthGate } from "./useAuthGate";
import { useSidebarWidth } from "./useSidebarWidth";
import { useChatCreation } from "./useChatCreation";
import { useCoBrowsePanel } from "./useCoBrowsePanel";
import { useTerminals } from "./useTerminals";
import { useOpenFileIndex } from "./useOpenFileIndex";
import { useViewerTabs } from "./useViewerTabs";
import { useWorkspaceNav } from "./useWorkspaceNav";
import { useWorkspaceShortcuts } from "./useWorkspaceShortcuts";
import ViewerTabs from "./ViewerTabs";
import { LogHeaderButton } from "./log/LogHeaderButton";
import { LogPanel } from "./log/LogPanel";
import { LazyViewer } from "./viewers/LazyViewer";
import { VIEWER_CHUNKS } from "./viewers/viewerChunks";
import AppViewer from "./viewers/AppViewer";
import type { WorkspaceView } from "./navParams";
import { ScheduledPage } from "./scheduled/ScheduledPage";
import { AppsPage } from "./apps/AppsPage";
import { CommandLinePage } from "./commandLine/CommandLinePage";
import { ConnectionsPage } from "./connections/ConnectionsPage";
import { PermissionsPage } from "./permissions/PermissionsPage";
import { editInChatRequest } from "@/lib/scheduleFormat";
import type { Schedule } from "@/lib/schedules";
import { CoBrowseChatContext } from "@/lib/coBrowseView";
import { logPanelEnabled } from "@/lib/logPanel";
import { shownViewer } from "@/lib/viewerFocus";
import { useTurnCompleteNotifications } from "@/hooks/useTurnCompleteNotifications";

const TerminalViewer = lazy(() => import("./viewers/TerminalViewer"));

const VIEW_TITLE_KEY: Record<WorkspaceView, MessageKey> = {
  scheduled: "scheduled",
  apps: "apps",
  permissions: "permissions",
  connections: "connections",
  cli: "commandLine",
};

export default function Workspace() {
  const isMobile = useIsMobile();
  const auth = useAuth();
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  const accessToken = freshAccessToken(auth);

  const me = useQuery<MeResponse | null>({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return await apiClient.get<MeResponse>("/api/me");
      } catch (e) {
        const err = e as ApiError;
        if (err.status === 409) return null;
        throw e;
      }
    },
    enabled: auth.isAuthenticated,
    staleTime: 30_000,
  });

  const ready = auth.isAuthenticated && me.isSuccess && me.data != null;
  const needsCompany = auth.isAuthenticated && me.isSuccess && me.data === null;

  const authSettling = isSessionRestorePending(auth) || me.isLoading;

  useEffect(() => {
    hydrateFromSession(accessToken);
  }, [accessToken]);

  useEffect(() => prefetchOnIdle(VIEWER_CHUNKS), []);

  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const explorerView = useExplorerView((s) => s.view);
  const setExplorerView = useExplorerView((s) => s.setView);
  const desktopMode =
    explorerView === "desktop" && !isMobile && auth.isAuthenticated;
  const [chatCollapsed, setChatCollapsed] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const {
    width: sidebarWidth,
    sidebarRef,
    onResizeStart: onSidebarResizeStart,
  } = useSidebarWidth();
  const [filesSectionOpen, setFilesSectionOpen] = useState(true);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<Chat | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const {
    chatId: activeChatId,
    filePath: activePath,
    openFilePaths,
    view: activeView,
    scheduleId: activeScheduleId,
    appSlug: activeAppSlug,
    connector: requestedConnector,
    portal: requestedPortal,
    setNav,
  } = useWorkspaceNav();
  const advanced = useAdvancedSection(
    activeView === "permissions" ||
      activeView === "connections" ||
      activeView === "cli",
  );

  const [chatSheetOpen, setChatSheetOpen] = useState(false);
  const {
    coBrowseActivity,
    coBrowseView,
    browserTurn,
    coBrowse,
    coBrowseChat,
    openCoBrowse,
    closeCoBrowse,
    viewerFocus,
    setViewerFocus,
  } = useCoBrowsePanel({
    activeChatId,
    accessToken,
    isMobile,
    setChatSheetOpen,
  });
  const logAllowed =
    logPanelEnabled(me.data) && activeChatId !== null && activeView === null;
  const [viewedApp, setViewedApp] = useState<ViewedApp | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const logShown = logAllowed && logOpen;
  const terminalTenantId = me.data?.company?.id ?? null;
  const {
    terminals,
    activeTerminal,
    setActiveTerminal,
    terminalsOpen,
    addTerminal,
    closeTerminal,
    closeAllTerminals,
  } = useTerminals(terminalTenantId);
  const shownFocus = shownViewer(viewerFocus, {
    file: activePath !== null,
    browser: coBrowse !== null,
    app: viewedApp !== null,
    log: logShown,
    terminal: terminalsOpen,
  });

  const selectChat = useCallback(
    (chatId: string | null) => {
      setCreateError(null);
      setNav({ chatId, view: null, scheduleId: null, appSlug: null });
    },
    [setNav],
  );
  const openSchedule = useCallback(
    (scheduleId: string | null) => {
      setChatCollapsed(false);
      setNav({ view: "scheduled", scheduleId, appSlug: null, chatId: null });
    },
    [setNav],
  );
  const openApp = useCallback(
    (appSlug: string | null) => {
      setChatCollapsed(false);
      setNav({ view: "apps", appSlug, scheduleId: null, chatId: null });
    },
    [setNav],
  );
  const openPage = useCallback(
    (view: "permissions" | "connections" | "cli") => {
      setChatCollapsed(false);
      setNav({ view, scheduleId: null, appSlug: null, chatId: null });
    },
    [setNav],
  );
  const editScheduleInChat = useCallback(
    (schedule: Schedule) => {
      saveLandingDraft({
        text: editInChatRequest(schedule),
        visibility: schedule.visibility,
        agent: null,
      });
      selectChat(null);
    },
    [selectChat],
  );
  const startChatWithDraft = useCallback(
    (text: string) => {
      saveLandingDraft({ text, visibility: "team", agent: null });
      selectChat(null);
    },
    [selectChat],
  );
  useTurnCompleteNotifications(selectChat);
  const fileIndex = useOpenFileIndex(openFilePaths, ready);
  const {
    revealSeq,
    bumpReveal,
    shakeSeq,
    bumpShake,
    focusFile,
    openTabs,
    openPaths,
    handleOpenFile,
    handleCloseTab,
    handleCloseAllTabs,
    handleCloseOtherTabs,
    handleCloseTabsToRight,
  } = useViewerTabs({
    setNav,
    setViewerFocus,
    setSidebarOpen,
    ready,
    fileIndex,
    openFilePaths,
    activePath,
    isMobile,
    desktopMode,
  });
  const { signIn, signUp } = useAuthActions();

  const { recoverSession, requireAuth } = useAuthGate({
    auth,
    ready,
    authSettling,
    signIn,
  });

  const navigate = useNavigate();
  const sendBlocked = useSendBlocked();
  const requireCanStartNewChat = useCallback(() => {
    if (!requireAuth()) return false;
    if (sendBlocked) {
      navigate("/billing");
      return false;
    }
    return true;
  }, [requireAuth, sendBlocked, navigate]);

  const [pendingExplorerAction, setPendingExplorerAction] =
    useState<ExplorerAction | null>(null);

  const triggerExplorerAction = useCallback(
    (action: ExplorerAction) => {
      if (!requireAuth()) return;
      setSidebarOpen(true);
      setFilesSectionOpen(true);
      setPendingExplorerAction(action);
    },
    [requireAuth],
  );

  const {
    emptyStateKey,
    startingMessage,
    composerShakeSignal,
    handleNewChat,
    handleEmptyComposerSubmit,
    activePendingMessage,
    clearPendingFor,
  } = useChatCreation({
    auth,
    ready,
    authSettling,
    recoverSession,
    signUp,
    sendBlocked,
    navigate,
    requireCanStartNewChat,
    selectChat,
    activeChatId,
    activeView,
    setNav,
    setCreateError,
  });

  const needsTerms =
    ready && me.data?.company != null && !me.data.company.terms_accepted;

  useWorkspaceShortcuts({
    focusMode,
    setFocusMode,
    setSidebarOpen,
    setSearchDialogOpen,
    onNewChat: handleNewChat,
  });

  const openFileByPath = useCallback(
    (path: string) => {
      const existing = cachedFolder(queryClient, folderOf(path))?.entries.find(
        (f) => f.path === path,
      );
      if (existing?.is_dir) return;
      const node: FileNode = existing ?? {
        path,
        name: basenameOf(path),
        is_dir: false,
        size: 0,
        modified_at: 0,
      };
      handleOpenFile(node);
      bumpReveal();
      bumpShake();
      if (isMobile) {
        setChatSheetOpen(false);
      } else if (window.innerWidth >= WIDE_LAYOUT_PX) {
        setSidebarOpen(true);
        setFilesSectionOpen(true);
      }
    },
    [queryClient, handleOpenFile, isMobile, bumpReveal, bumpShake],
  );

  useEffect(() => subscribeOpenFile(openFileByPath), [openFileByPath]);
  useEffect(
    () =>
      subscribeOpenApp((app) => {
        setViewedApp(app);
        setViewerFocus("app");
        // The viewer shows only while no workspace page is open: opening an
        // app from the Apps page leaves the page, as opening a terminal does.
        setNav({ view: null, scheduleId: null, appSlug: null });
        if (isMobile) setChatSheetOpen(false);
      }),
    [isMobile, setNav, setViewerFocus],
  );

  const viewerOpen =
    activePath !== null ||
    coBrowse !== null ||
    viewedApp !== null ||
    logShown ||
    terminalsOpen;
  const desktopViewerSplit = !isMobile && viewerOpen;
  // Hide chat and Focus belong to an open viewer. However the viewer closed
  // (tab ×, Close all, browser Minimise or Stop), they end with it, or the
  // user is left without sidebars and with no button to bring them back.
  useEffect(() => {
    if (desktopViewerSplit) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFocusMode(false);
    setChatCollapsed(false);
  }, [desktopViewerSplit]);
  const themeBanner = runtimeConfig()?.theme?.banner ?? null;
  // The site that frames the chat has its own banner, and a link of this one
  // would open the site inside its own panel.
  const bannerNav =
    themeBanner &&
    !framedByAnotherSite() &&
    bannerLinks(themeBanner.nav, me.data?.nav_links);
  const chatHidden =
    desktopViewerSplit && activeView === null && (chatCollapsed || focusMode);
  const showSidebar = !isMobile && sidebarOpen && !focusMode;
  const accountControls = (
    <>
      {!auth.isAuthenticated && !authSettling && (
        <a
          href={withBase("/about")}
          className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
        >
          {t("about")}
        </a>
      )}
      <UserMenu onSignInClick={signIn} onSignUpClick={signUp} />
    </>
  );
  const mobileMenuButton =
    isMobile && !sidebarOpen ? (
      <Button
        size="icon"
        variant="ghost"
        className="h-9 w-9 pointer-coarse:size-[44px] [&_svg]:!h-6 [&_svg]:!w-6"
        onClick={() => setSidebarOpen(true)}
        aria-label={t("openSidebar")}
      >
        <Menu />
      </Button>
    ) : null;
  const hideChatControl =
    desktopViewerSplit && !desktopMode && !chatHidden ? (
      <LayoutButton
        label={t("hideChat")}
        onClick={() => {
          setFocusMode(false);
          setChatCollapsed(true);
        }}
      >
        <PanelRightClose />
      </LayoutButton>
    ) : null;
  const topBar = (
    <div
      dir={uiDir()}
      className="flex h-12 shrink-0 items-center justify-between gap-2 bg-[var(--color-background)] px-3"
    >
      {/* The brand sits at the top of the sidebar; a new chat's row names
          the chat it is about to start. */}
      <span className="flex min-w-0 items-center gap-2">
        {mobileMenuButton}
        {activeView === null && activeChatId === null && (
          <span
            data-testid="new-chat-title"
            className="truncate text-[13px] font-medium text-[var(--color-text)]"
          >
            {t("newChat")}
          </span>
        )}
      </span>
      <div className="flex items-center gap-1">
        {hideChatControl}
        {accountControls}
      </div>
    </div>
  );
  // An open chat's header is the column's one row: it carries the shell's
  // controls too, except on a phone with a viewer open, where the chat is a
  // sheet and the bar above the viewer keeps them.
  const chatHasHeader = activeView === null && activeChatId !== null;
  const chatHeaderOwnsShell =
    chatHasHeader && !chatHidden && !(isMobile && viewerOpen);
  const closeViewer = () => {
    setViewedApp(null);
    setLogOpen(false);
    closeAllTerminals();
    if (coBrowse && activeChatId && browserTurn)
      closeCoBrowse(activeChatId, browserTurn);
    handleCloseAllTabs();
  };
  const viewerActions =
    !isMobile && !desktopMode ? (
      <>
        <LayoutButton
          label={focusMode ? t("exitFocus") : t("focus")}
          onClick={() => setFocusMode((f) => !f)}
        >
          {focusMode ? <Minimize2 /> : <Maximize2 />}
        </LayoutButton>
        {chatHidden && !bannerNav && (
          <div className="ms-1 flex items-center gap-1">{accountControls}</div>
        )}
      </>
    ) : null;
  const downloadTab = (file: FileNode) =>
    void downloadFile(file.path, basenameOf(file.path)).catch((error) =>
      logger("Workspace").error("Download failed:", error),
    );
  const viewerTabs = (
    <ViewerTabs
      openFiles={openTabs}
      activePath={activePath}
      onActivate={(f) => focusFile(f.path)}
      onClose={handleCloseTab}
      onCloseOthers={handleCloseOtherTabs}
      onCloseToRight={handleCloseTabsToRight}
      onCloseAll={handleCloseAllTabs}
      onDownload={downloadTab}
      coBrowse={coBrowse}
      focus={shownFocus}
      onFocusCoBrowse={() => setViewerFocus("browser")}
      app={
        viewedApp
          ? {
              label: viewedApp.slug,
              view: (
                <AppViewer
                  key={`${viewedApp.host}:${viewedApp.access}:${viewedApp.path}`}
                  app={viewedApp}
                />
              ),
            }
          : null
      }
      onFocusApp={() => setViewerFocus("app")}
      onCloseApp={() => setViewedApp(null)}
      log={
        logShown && activeChatId ? (
          <LogPanel
            chatId={activeChatId}
            onWatchBrowser={
              browserTurn
                ? () => {
                    openCoBrowse(activeChatId);
                    setViewerFocus("browser");
                  }
                : null
            }
          />
        ) : null
      }
      onFocusLog={() => setViewerFocus("log")}
      onCloseLog={() => setLogOpen(false)}
      terminals={
        terminalTenantId === null
          ? []
          : terminals.map((term) => ({
              id: term.id,
              label:
                term.n === 1
                  ? t("terminal")
                  : t("terminalNumbered", { n: term.n }),
              view: (
                <LazyViewer>
                  <TerminalViewer
                    tenantId={terminalTenantId}
                    accessToken={accessToken}
                    active={
                      shownFocus === "terminal" && activeTerminal === term.id
                    }
                  />
                </LazyViewer>
              ),
            }))
      }
      activeTerminal={activeTerminal}
      onFocusTerminal={(id) => {
        setActiveTerminal(id);
        setViewerFocus("terminal");
      }}
      onCloseTerminal={closeTerminal}
      actions={viewerActions}
    />
  );
  // While the agent browses or waits on the person and the view is closed,
  // the chat header offers it back; an older browser opens from its turn's
  // chip or the log.
  const needsYou = coBrowseActivity.help !== null;
  const browserPill =
    coBrowseView === "available" &&
    activeChatId &&
    (needsYou || coBrowseActivity.live) ? (
      <BrowserReopenPill
        needsYou={needsYou}
        onOpen={() => openCoBrowse(activeChatId)}
      />
    ) : null;
  const openTerminal = () => {
    if (!requireAuth() || terminalTenantId === null) return;
    addTerminal();
    setViewerFocus("terminal");
    if (activeView !== null)
      setNav({ view: null, scheduleId: null, appSlug: null });
    if (isMobile) setChatSheetOpen(false);
  };
  const openLog = () => {
    setLogOpen(true);
    setViewerFocus("log");
    if (isMobile) setChatSheetOpen(false);
  };
  const logControls =
    logAllowed && activeChatId ? (
      <LogHeaderButton
        chatId={activeChatId}
        panelShown={shownFocus === "log"}
        onOpen={openLog}
      />
    ) : null;
  const chatSurface =
    activeView === "scheduled" ? (
      <ScheduledPage
        scheduleId={activeScheduleId}
        onOpenSchedule={openSchedule}
        onOpenChat={selectChat}
        onEditInChat={editScheduleInChat}
      />
    ) : activeView === "apps" ? (
      <AppsPage
        appSlug={activeAppSlug}
        onOpenApp={openApp}
        onAskAssistant={startChatWithDraft}
      />
    ) : activeView === "permissions" ? (
      <PermissionsPage />
    ) : activeView === "connections" ? (
      <ConnectionsPage
        connector={requestedConnector}
        portal={requestedPortal}
      />
    ) : activeView === "cli" ? (
      <CommandLinePage />
    ) : activeChatId ? (
      <CoBrowseChatContext.Provider value={coBrowseChat}>
        <ChatPane
          chatId={activeChatId}
          initialMessage={activePendingMessage}
          onInitialMessageSent={() =>
            activeChatId !== null && clearPendingFor(activeChatId)
          }
          headerStart={chatHeaderOwnsShell ? mobileMenuButton : null}
          headerEnd={chatHeaderOwnsShell && !bannerNav ? accountControls : null}
          headerAction={
            logControls || browserPill || hideChatControl ? (
              <>
                {logControls}
                {browserPill}
                {hideChatControl}
              </>
            ) : null
          }
        />
      </CoBrowseChatContext.Provider>
    ) : startingMessage !== null ? (
      <div className="flex h-full flex-col bg-[var(--color-background)]">
        <div className="mx-auto w-full max-w-[55.44rem] px-4 pt-4">
          <PendingUserBubble text={startingMessage} />
        </div>
      </div>
    ) : (
      <EmptyChatState
        key={emptyStateKey}
        onSubmit={(text, opts) => {
          setCreateError(null);
          void handleEmptyComposerSubmit(text, opts);
        }}
        requireAuth={requireAuth}
        filesReady={ready}
        shakeSignal={composerShakeSignal}
        notice={createError}
      />
    );
  const sidebarProps = {
    activeChatId,
    activePath,
    revealSeq,
    shakeSeq,
    openPaths,
    ready,
    requireAuth,
    onRenameChat: setRenameTarget,
    scheduledActive: activeView === "scheduled",
    onOpenScheduled: () => {
      if (!requireAuth()) return;
      openSchedule(null);
    },
    appsActive: activeView === "apps",
    onOpenApps: () => {
      if (!requireAuth()) return;
      openApp(null);
    },
    advancedOpen: advanced.open,
    onAdvancedToggle: advanced.toggle,
    permissionsActive: activeView === "permissions",
    onOpenPermissions: () => {
      if (!requireAuth()) return;
      openPage("permissions");
    },
    connectionsActive: activeView === "connections",
    onOpenConnections: () => {
      if (!requireAuth()) return;
      openPage("connections");
    },
    onOpenTerminal: terminalTenantId === null ? null : openTerminal,
    cliActive: activeView === "cli",
    onOpenCli: () => {
      if (!requireAuth()) return;
      openPage("cli");
    },
    onOpenSearch: () => {
      if (!requireAuth()) return;
      setSearchDialogOpen(true);
    },
    filesSectionOpen,
    onFilesSectionToggle: () => setFilesSectionOpen((o) => !o),
    pendingExplorerAction,
    onPendingExplorerActionConsumed: () => setPendingExplorerAction(null),
  };
  const openPageFromPhoneSidebar = (view: WorkspaceView) => {
    if (!requireAuth()) return;
    setNav({
      view,
      scheduleId: null,
      appSlug: null,
      chatId: null,
      filePath: null,
    });
    setChatSheetOpen(true);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-full flex-col">
      <IdlePresenceController />
      {isRenewError(auth.error) && <SessionExpiredBanner onResignin={signIn} />}
      {bannerNav && (
        <AppBanner nav={bannerNav} themeToggle={themeBanner.themeToggle}>
          {accountControls}
        </AppBanner>
      )}

      <div dir={uiDir()} className="relative flex flex-1 overflow-hidden">
        {desktopMode ? (
          <div dir="ltr" className="min-w-0 flex-1">
            <Desktop
              icons={
                <Explorer
                  activePath={activePath}
                  revealSeq={revealSeq}
                  shakeSeq={shakeSeq}
                  openPaths={openPaths}
                  onOpen={handleOpenFile}
                  headerless
                  enabled={ready}
                  requireAuth={requireAuth}
                />
              }
              chatList={
                <>
                  <div className="flex shrink-0 flex-col gap-2 p-2.5">
                    <NewChatButton
                      testId="desktop-new-chat"
                      onClick={() => handleNewChat()}
                    />
                    <SearchChatsButton onClick={sidebarProps.onOpenSearch} />
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    <ChatListPane
                      section="schedule-runs"
                      activeChatId={activeChatId}
                      onSelectChat={selectChat}
                      onRenameChat={setRenameTarget}
                      enabled={ready}
                    />
                    <ChatListPane
                      section="chats"
                      activeChatId={activeChatId}
                      onSelectChat={selectChat}
                      onRenameChat={setRenameTarget}
                      enabled={ready}
                    />
                  </div>
                </>
              }
              chatSurface={chatSurface}
              chatKey={`${activeChatId}:${activeView}`}
              viewer={desktopViewerSplit ? viewerTabs : null}
              viewerTitle={
                shownFocus === "browser"
                  ? t("browser")
                  : shownFocus === "app"
                    ? (viewedApp?.slug ?? "")
                    : shownFocus === "log"
                      ? t("log")
                      : shownFocus === "terminal"
                        ? t("terminal")
                        : basenameOf(activePath ?? "")
              }
              viewerKey={shownFocus === "file" ? activePath : shownFocus}
              onCloseViewer={closeViewer}
              accountControls={bannerNav ? null : accountControls}
              onOpenScheduled={sidebarProps.onOpenScheduled}
              onOpenApps={sidebarProps.onOpenApps}
              onOpenPermissions={sidebarProps.onOpenPermissions}
              onOpenConnections={sidebarProps.onOpenConnections}
              onOpenCli={sidebarProps.onOpenCli}
              onExit={() => setExplorerView("icons")}
            />
          </div>
        ) : (
          <>
            {showSidebar && (
              <div
                ref={sidebarRef}
                data-testid="workspace-sidebar"
                className="relative h-full min-w-[200px] border-e border-[var(--color-border)]"
                style={{ width: sidebarWidth }}
              >
                <Sidebar
                  {...sidebarProps}
                  showBrand={bannerNav === null}
                  onNewChat={handleNewChat}
                  onOpenFile={handleOpenFile}
                  onSelectChat={selectChat}
                  onCloseSidebar={() => setSidebarOpen(false)}
                />
                <ResizeGrip
                  label={t("resizeSidebar")}
                  onPointerDown={onSidebarResizeStart}
                />
              </div>
            )}
            {!isMobile && !sidebarOpen && !focusMode && (
              <SidebarRail
                showBrand={bannerNav === null}
                onOpenSidebar={() => setSidebarOpen(true)}
                onNewChat={() => handleNewChat()}
                onOpenSearch={sidebarProps.onOpenSearch}
                onOpenScheduled={sidebarProps.onOpenScheduled}
                onOpenApps={sidebarProps.onOpenApps}
                onOpenPermissions={sidebarProps.onOpenPermissions}
                onOpenConnections={sidebarProps.onOpenConnections}
                onOpenTerminal={sidebarProps.onOpenTerminal}
                onOpenCli={sidebarProps.onOpenCli}
                onExplorerAction={triggerExplorerAction}
              />
            )}

            {/* Desktop: the sidebar (min 200px) gives way before the chat does. */}
            <div
              dir="ltr"
              className="relative flex min-w-0 flex-1 flex-col overflow-hidden lg:min-w-[360px]"
            >
              {chatHeaderOwnsShell
                ? null
                : bannerNav
                  ? mobileMenuButton && (
                      <div
                        data-testid="chat-menu-bar"
                        dir={uiDir()}
                        className="flex h-11 shrink-0 items-center bg-[var(--color-background)] px-2"
                      >
                        {mobileMenuButton}
                      </div>
                    )
                  : (isMobile || !desktopViewerSplit) && topBar}
              <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
                {isMobile ? (
                  !viewerOpen ? (
                    chatSurface
                  ) : (
                    <div className="flex h-full flex-col">
                      <div className="relative min-h-0 flex-1 overflow-hidden">
                        {viewerTabs}
                        <MobileChatSheet
                          open={chatSheetOpen}
                          onOpenChange={setChatSheetOpen}
                        >
                          {chatSurface}
                        </MobileChatSheet>
                      </div>
                      <MobileViewBar
                        active={chatSheetOpen ? "chat" : "viewer"}
                        viewer={shownFocus}
                        onChat={() => setChatSheetOpen(true)}
                        onViewer={() => setChatSheetOpen(false)}
                        onFiles={() => setSidebarOpen(true)}
                      />
                    </div>
                  )
                ) : (
                  <div className="flex h-full flex-col">
                    <PanelGroup
                      direction="horizontal"
                      className="h-full min-w-0 flex-1"
                      autoSaveId="ui-center"
                    >
                      {desktopViewerSplit && (
                        <Panel
                          id="viewer"
                          order={1}
                          defaultSize={chatHidden ? 100 : 60}
                          minSize={25}
                          className={
                            activeView === null ? "flex flex-col" : "hidden"
                          }
                        >
                          {viewerTabs}
                        </Panel>
                      )}
                      {desktopViewerSplit &&
                        !chatHidden &&
                        activeView === null && (
                          <PanelResizeHandle className="group relative w-1.5 bg-transparent">
                            <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[var(--color-border)] transition-all group-hover:w-1 group-hover:bg-[var(--color-accent)] group-data-[resize-handle-active]:w-1 group-data-[resize-handle-active]:bg-[var(--color-accent)]" />
                          </PanelResizeHandle>
                        )}
                      {!chatHidden && (
                        <Panel
                          id="chat"
                          order={2}
                          defaultSize={desktopViewerSplit ? 40 : 100}
                          minSize={25}
                          className="flex flex-col"
                        >
                          {!bannerNav &&
                            !chatHeaderOwnsShell &&
                            desktopViewerSplit &&
                            topBar}
                          <div className="min-h-0 flex-1">{chatSurface}</div>
                        </Panel>
                      )}
                    </PanelGroup>
                    {chatHidden && !focusMode && (
                      <CollapsedChatBar
                        chatId={activeView === null ? activeChatId : null}
                        fallbackTitle={
                          activeView
                            ? t(VIEW_TITLE_KEY[activeView])
                            : t("newChat")
                        }
                        onExpand={() => setChatCollapsed(false)}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {sidebarOpen && isMobile && (
        <Overlay side="start" onClose={() => setSidebarOpen(false)}>
          {/* The phone's sidebar: a page opens over the chat sheet, and
              every choice closes the overlay. */}
          <Sidebar
            {...sidebarProps}
            showBrand={bannerNav === null}
            onNewChat={(msg) => {
              handleNewChat(msg);
              setSidebarOpen(false);
            }}
            onOpenScheduled={() => openPageFromPhoneSidebar("scheduled")}
            onOpenApps={() => openPageFromPhoneSidebar("apps")}
            onOpenPermissions={() => openPageFromPhoneSidebar("permissions")}
            onOpenConnections={() => openPageFromPhoneSidebar("connections")}
            onOpenTerminal={
              terminalTenantId === null
                ? null
                : () => {
                    openTerminal();
                    setSidebarOpen(false);
                  }
            }
            onOpenCli={() => openPageFromPhoneSidebar("cli")}
            onOpenFile={(f) => {
              handleOpenFile(f);
              setSidebarOpen(false);
            }}
            onSelectChat={(id) => {
              selectChat(id);
              setSidebarOpen(false);
              setChatSheetOpen(true);
            }}
            onCloseSidebar={() => setSidebarOpen(false)}
          />
        </Overlay>
      )}

      <ChatSearchDialog
        open={searchDialogOpen}
        onOpenChange={setSearchDialogOpen}
        onSelectChat={selectChat}
        onNewChat={() => handleNewChat()}
      />

      <RenameChatDialog
        chat={renameTarget}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
        onUpdated={() => {}}
      />
      <FirstShareNoticeModal />

      <AccountSetupDialogs
        needsCompany={needsCompany}
        needsTerms={needsTerms}
        onAccountChanged={() => void me.refetch()}
      />
    </div>
  );
}
