import { useCallback, useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import { basenameOf } from "@/lib/chatInsert";
import type { ViewerFocus } from "@/lib/viewerFocus";
import type { FileNode } from "@/types";

import { WIDE_LAYOUT_PX } from "./LayoutControls";
import type { WorkspaceNav } from "./navParams";
import { closeAllTabs, closeOtherTabs, closeTabsToRight } from "./tabActions";

interface ViewerTabsInput {
  setNav: (updates: Partial<WorkspaceNav>, replace?: boolean) => void;
  setViewerFocus: Dispatch<SetStateAction<ViewerFocus>>;
  setSidebarOpen: Dispatch<SetStateAction<boolean>>;
  ready: boolean;
  fileIndex: FileNode[] | undefined;
  openFilePaths: string[];
  activePath: string | null;
  isMobile: boolean;
  desktopMode: boolean;
}

// Owns the file tabs of the viewer: the open tabs as file nodes, the active
// one, opening and closing them (one, others, to the right, all), and the
// reveal/shake signals that point the explorer at the active file. The tab
// list itself lives in the URL (`useWorkspaceNav`).
export function useViewerTabs({
  setNav,
  setViewerFocus,
  setSidebarOpen,
  ready,
  fileIndex,
  openFilePaths,
  activePath,
  isMobile,
  desktopMode,
}: ViewerTabsInput) {
  const [revealSeq, setRevealSeq] = useState(0);
  const bumpReveal = useCallback(() => setRevealSeq((s) => s + 1), []);
  const [shakeSeq, setShakeSeq] = useState(0);
  const bumpShake = useCallback(() => setShakeSeq((s) => s + 1), []);
  const focusFile = useCallback(
    (filePath: string | null, replace = false) => {
      if (filePath !== null) {
        setViewerFocus("file");
        bumpReveal();
      }
      setNav({ filePath }, replace);
    },
    [setNav, setViewerFocus, bumpReveal],
  );
  const resolveFileNode = useCallback(
    (path: string): FileNode => {
      const known = fileIndex?.find((f) => f.path === path);
      if (known) return known;
      return {
        path,
        name: basenameOf(path),
        is_dir: false,
        size: 0,
        modified_at: 0,
        sizeUnknown: ready && fileIndex === undefined,
      };
    },
    [ready, fileIndex],
  );
  const openTabs = useMemo(
    () => openFilePaths.map(resolveFileNode),
    [openFilePaths, resolveFileNode],
  );
  const openPaths = useMemo(
    () => new Set(openTabs.map((f) => f.path)),
    [openTabs],
  );

  const handleOpenFile = useCallback(
    (file: FileNode) => {
      setViewerFocus("file");
      // Laptop widths: give the file the room (the sidebar is a rail until
      // reopened). Wide screens keep it open for picking the next file.
      if (!isMobile && !desktopMode && window.innerWidth < WIDE_LAYOUT_PX)
        setSidebarOpen(false);
      const nextPaths = openFilePaths.includes(file.path)
        ? openFilePaths
        : [...openFilePaths, file.path];
      setNav({
        filePaths: nextPaths,
        filePath: file.path,
        view: null,
        scheduleId: null,
        appSlug: null,
      });
    },
    // setSidebarOpen is a state setter (stable); it is listed only because
    // it now arrives as an argument.
    [
      openFilePaths,
      setNav,
      setViewerFocus,
      isMobile,
      desktopMode,
      setSidebarOpen,
    ],
  );

  const handleCloseTab = useCallback(
    (file: FileNode) => {
      const idx = openFilePaths.indexOf(file.path);
      if (idx === -1) return;
      const nextPaths = openFilePaths.filter((p) => p !== file.path);
      if (activePath === file.path) {
        const replacementPath = nextPaths[idx] ?? nextPaths[idx - 1] ?? null;
        if (replacementPath !== null) setViewerFocus("file");
        setNav({ filePaths: nextPaths, filePath: replacementPath }, true);
      } else {
        setNav({ filePaths: nextPaths }, true);
      }
    },
    [openFilePaths, activePath, setNav, setViewerFocus],
  );

  const handleCloseAllTabs = useCallback(() => {
    setNav(closeAllTabs(), true);
  }, [setNav]);
  const handleCloseOtherTabs = useCallback(
    (file: FileNode) => {
      setViewerFocus("file");
      setNav(closeOtherTabs(openFilePaths, file.path), true);
    },
    [openFilePaths, setNav, setViewerFocus],
  );
  const handleCloseTabsToRight = useCallback(
    (file: FileNode) => {
      setNav(closeTabsToRight(openFilePaths, file.path, activePath), true);
    },
    [openFilePaths, activePath, setNav],
  );

  return {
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
  };
}
