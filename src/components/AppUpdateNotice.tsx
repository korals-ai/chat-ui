import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { UpdateRequiredDialog } from "@/components/UpdateRequiredDialog";
import { t } from "@/i18n";
import { fetchServedShell } from "@/lib/appShell";
import {
  isOtherBuild,
  isSafeToReload,
  reloadPage,
  runningBuildVersion,
  servedBuildVersion,
  serverUpdateVerdict,
  subscribeServerUpdate,
  UPDATE_CHECK_INTERVAL_MS,
} from "@/lib/appUpdate";
import { hasActiveTurn, subscribeTurnComplete } from "@/lib/chatSessionPool";
import { hasUnsentText } from "@/lib/composerDrafts";
import { logger } from "@/lib/log";

const log = logger("app-update");
const TOAST_ID = "app-update";

function offerReload(): void {
  toast(t("shellUpdateAvailable"), {
    id: TOAST_ID,
    duration: Infinity,
    action: {
      label: t("shellUpdateReload"),
      onClick: () => reloadPage(),
    },
  });
}

// Watches for a release replacing the running build and for a chunk this tab
// can no longer load; either offers a reload. The page reloads by itself only
// on a new served build, while hidden with no turn running and nothing typed.
// A chat socket that refused this build (4426) blocks the app until the
// member reloads.
export function AppUpdateNotice() {
  const verdict = useSyncExternalStore(
    subscribeServerUpdate,
    serverUpdateVerdict,
  );

  useEffect(() => {
    const running = runningBuildVersion(document);
    let pending = false;
    let disposed = false;

    const reloadIfSafe = () => {
      if (
        pending &&
        isSafeToReload({
          hidden: document.visibilityState === "hidden",
          turnActive: hasActiveTurn(),
          unsentText: hasUnsentText(),
        })
      ) {
        log.info("reloading a hidden, idle tab onto the new build");
        reloadPage();
      }
    };

    const check = async () => {
      if (pending || running === null) return reloadIfSafe();
      const served = await servedBuildVersion(fetch);
      if (disposed || !isOtherBuild(running, served)) return;
      log.info("build %s replaced by %s", running, served);
      pending = true;
      void fetchServedShell();
      offerReload();
      reloadIfSafe();
    };

    // Never a reload by itself here: the toast lets the member pick the moment.
    const onPreloadError = (event: Event) => {
      log.warn(
        "a chunk failed to load",
        (event as Event & { payload?: unknown }).payload,
      );
      offerReload();
    };
    const onVisibility = () => void check();

    const timer = window.setInterval(
      () => void check(),
      UPDATE_CHECK_INTERVAL_MS,
    );
    window.addEventListener("vite:preloadError", onPreloadError);
    window.addEventListener("focus", onVisibility);
    document.addEventListener("visibilitychange", onVisibility);
    const unsubscribeTurns = subscribeTurnComplete(reloadIfSafe);
    void check();

    return () => {
      disposed = true;
      window.clearInterval(timer);
      window.removeEventListener("vite:preloadError", onPreloadError);
      window.removeEventListener("focus", onVisibility);
      document.removeEventListener("visibilitychange", onVisibility);
      unsubscribeTurns();
    };
  }, []);

  return verdict === "required" ? (
    <UpdateRequiredDialog onUpdate={reloadPage} />
  ) : null;
}
