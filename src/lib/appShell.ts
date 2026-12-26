// The service worker that keeps the app shell and the viewer chunks
// (vite-plugins/app-shell.ts). It never decides which build runs: the page
// learns of a release from /version (appUpdate.ts) and the worker only
// fetches the new shell ahead of the reload.

import { appUrl, withBase } from "@/lib/basePath";
import { logger } from "@/lib/log";

const log = logger("app-shell");
const SW_URL = "/sw.js";
// vite-plugins/app-shell.ts names it.
const ASSET_CACHE = "assets";

type Workers = Pick<ServiceWorkerContainer, "register" | "getRegistration">;

function workers(): Workers | null {
  return typeof navigator !== "undefined" && "serviceWorker" in navigator
    ? navigator.serviceWorker
    : null;
}

export function registerAppShell(container: Workers | null = workers()): void {
  if (!container) return;
  container
    .register(withBase(SW_URL), { scope: withBase("/") })
    .catch((err: unknown) => {
      log.warn("service worker not registered", err);
    });
}

// A new /version means a new sw.js: installing it now downloads the new
// shell while the member works, so the reload that follows is quick.
export async function fetchServedShell(
  container: Workers | null = workers(),
): Promise<void> {
  const registration = await container?.getRegistration(withBase("/"));
  await registration?.update().catch((err: unknown) => {
    log.warn("service worker update failed", err);
  });
}

export async function clearCachedAssets(
  cacheStorage: CacheStorage | undefined = globalThis.caches,
): Promise<void> {
  if (!cacheStorage) return;
  // The app may share its origin with another site, whose caches stay.
  // Workbox ends its own caches' names with the worker's scope.
  const scope = appUrl("/");
  const names = (await cacheStorage.keys()).filter(
    (name) => name === ASSET_CACHE || name.endsWith(scope),
  );
  await Promise.all(names.map((name) => cacheStorage.delete(name)));
}
