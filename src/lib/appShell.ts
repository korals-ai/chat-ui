// The service worker that keeps the app shell and the viewer chunks
// (vite-plugins/app-shell.ts). It never decides which build runs: the page
// learns of a release from /version (appUpdate.ts) and the worker only
// fetches the new shell ahead of the reload.

import { logger } from "@/lib/log";

const log = logger("app-shell");
const SW_URL = "/sw.js";
const SCOPE = "/";

type Workers = Pick<ServiceWorkerContainer, "register" | "getRegistration">;

function workers(): Workers | null {
  return typeof navigator !== "undefined" && "serviceWorker" in navigator
    ? navigator.serviceWorker
    : null;
}

export function registerAppShell(container: Workers | null = workers()): void {
  if (!container) return;
  container.register(SW_URL, { scope: SCOPE }).catch((err: unknown) => {
    log.warn("service worker not registered", err);
  });
}

// A new /version means a new sw.js: installing it now downloads the new
// shell while the member works, so the reload that follows is quick.
export async function fetchServedShell(
  container: Workers | null = workers(),
): Promise<void> {
  const registration = await container?.getRegistration(SCOPE);
  await registration?.update().catch((err: unknown) => {
    log.warn("service worker update failed", err);
  });
}

export async function clearCachedAssets(
  cacheStorage: CacheStorage | undefined = globalThis.caches,
): Promise<void> {
  if (!cacheStorage) return;
  const names = await cacheStorage.keys();
  await Promise.all(names.map((name) => cacheStorage.delete(name)));
}
