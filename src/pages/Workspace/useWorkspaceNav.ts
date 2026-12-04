import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";

import { readNav, writeNav, type WorkspaceNav } from "./navParams";

// Owns the Workspace's URL state: what the search params say is open (chat,
// file tabs, page and its target), and `setNav`, which writes updates back.
// `setNav` builds on the latest params it wrote, not the last render's, so
// two updates in one tick do not drop each other.
export function useWorkspaceNav() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchParamsKey = searchParams.toString();
  const nav = useMemo(() => {
    const nav = readNav(searchParams);
    const openFilePaths =
      nav.filePath && !nav.filePaths.includes(nav.filePath)
        ? [...nav.filePaths, nav.filePath]
        : nav.filePaths;
    return {
      chatId: nav.chatId,
      filePath: nav.filePath,
      openFilePaths,
      view: nav.view,
      scheduleId: nav.scheduleId,
      appSlug: nav.appSlug,
      connector: nav.connector,
      portal: nav.portal,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParamsKey]);

  const latestParams = useRef(searchParams);
  useLayoutEffect(() => {
    latestParams.current = searchParams;
  }, [searchParams]);
  const setNav = useCallback(
    (updates: Partial<WorkspaceNav>, replace = false) => {
      const next = writeNav(latestParams.current, updates);
      latestParams.current = next;
      setSearchParams(next, { replace });
    },
    [setSearchParams],
  );

  return { ...nav, setNav };
}
