import { useEffect, useMemo, useRef, useState } from "react";

import { useChatActor } from "@/hooks/useChatActor";
import { useCoBrowseActive } from "@/hooks/useCoBrowseActive";
import {
  coBrowseVisibility,
  revealsBrowser,
  useCoBrowseView,
} from "@/lib/coBrowseView";
import { subscribeOpenBrowser } from "@/lib/openBrowserBus";
import type { ViewerFocus } from "@/lib/viewerFocus";

// The open chat's co-browse view (the agent's browser beside the chat) and
// which viewer tab has the focus: the browser takes it when a live turn
// starts browsing, and hands it back to the file when the view goes.
export function useCoBrowsePanel({
  activeChatId,
  accessToken,
  isMobile,
  setChatSheetOpen,
}: {
  activeChatId: string | null;
  accessToken: string | null;
  isMobile: boolean;
  setChatSheetOpen: (open: boolean) => void;
}) {
  const coBrowseActivity = useCoBrowseActive(activeChatId, accessToken);
  const activeChatActor = useChatActor(activeChatId);
  const coBrowseClosedTurn = useCoBrowseView((s) =>
    activeChatId ? s.closed[activeChatId] : undefined,
  );
  const coBrowseOpened = useCoBrowseView((s) =>
    activeChatId ? s.opened[activeChatId] === true : false,
  );
  const closeCoBrowse = useCoBrowseView((s) => s.close);
  const openCoBrowse = useCoBrowseView((s) => s.open);
  const coBrowseView = coBrowseVisibility(
    coBrowseActivity,
    coBrowseClosedTurn,
    coBrowseOpened,
  );
  const browserTurn = coBrowseActivity.browserTurn;
  const coBrowseControlled = useCoBrowseView((s) =>
    activeChatId ? s.controlled[activeChatId] === true : false,
  );
  // Auto-shown for a live turn: remember it, so the view does not vanish when
  // the turn ends (the agent hands a challenge to the human by ending it).
  useEffect(() => {
    if (coBrowseView === "shown" && activeChatId && !coBrowseOpened)
      openCoBrowse(activeChatId);
  }, [coBrowseView, activeChatId, coBrowseOpened, openCoBrowse]);
  const coBrowse =
    coBrowseView === "shown" && activeChatId && browserTurn
      ? {
          chatId: activeChatId,
          accessToken,
          canDrive: activeChatActor.canAct,
          live: coBrowseActivity.live,
          onHide: () => closeCoBrowse(activeChatId, browserTurn),
          onEnd: () => closeCoBrowse(activeChatId, browserTurn),
        }
      : null;
  const coBrowseAvailable = coBrowse != null;
  const coBrowseChat = useMemo(
    () => ({
      browserTurn,
      viewShown: coBrowseAvailable,
      inControl: coBrowseControlled,
    }),
    [browserTurn, coBrowseAvailable, coBrowseControlled],
  );
  const [viewerFocus, setViewerFocus] = useState<ViewerFocus>("file");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setViewerFocus((f) =>
      coBrowseAvailable ? "browser" : f === "browser" ? "file" : f,
    );
  }, [coBrowseAvailable]);
  useEffect(
    () =>
      subscribeOpenBrowser(() => {
        if (activeChatId && browserTurn) {
          openCoBrowse(activeChatId);
          setViewerFocus("browser");
          if (isMobile) setChatSheetOpen(false);
        }
      }),
    [activeChatId, browserTurn, openCoBrowse, isMobile, setChatSheetOpen],
  );
  // The moment a live turn starts browsing, the view comes to the front
  // once per turn: its tab, and on a phone over the chat sheet.
  const revealedTurns = useRef(new Set<string>());
  useEffect(() => {
    if (!revealsBrowser(coBrowseActivity, coBrowseView, revealedTurns.current))
      return;
    revealedTurns.current.add(coBrowseActivity.browserTurn ?? "");
    setViewerFocus("browser");
    if (isMobile) setChatSheetOpen(false);
  }, [coBrowseActivity, coBrowseView, isMobile, setChatSheetOpen]);

  return {
    coBrowseActivity,
    coBrowseView,
    browserTurn,
    coBrowse,
    coBrowseChat,
    openCoBrowse,
    closeCoBrowse,
    viewerFocus,
    setViewerFocus,
  };
}
