import { readFileSync } from "node:fs";
import path from "node:path";
import { VitePWA } from "vite-plugin-pwa";

// The service worker. It answers no navigation, so index.html always comes
// from the server and a reload never shows a build older than the served one.
// It precaches only what index.html loads and keeps any other hashed asset
// once fetched; nothing else (/api, /config.json, /version, sockets, auth)
// matches a route, so the browser fetches it as if there were no worker.

export function shellEntries<Entry extends { url: string }>(
  entries: readonly Entry[],
  indexHtml: string,
): Entry[] {
  return entries.filter((entry) => indexHtml.includes(`"/${entry.url}"`));
}

export function appShell(outDir: string) {
  return VitePWA({
    registerType: "autoUpdate",
    injectRegister: null,
    manifest: false,
    filename: "sw.js",
    workbox: {
      globPatterns: ["assets/*.{js,css}", "logo.svg"],
      manifestTransforms: [
        (entries) => ({
          manifest: shellEntries(
            entries,
            readFileSync(path.join(outDir, "index.html"), "utf8"),
          ),
          warnings: [],
        }),
      ],
      maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      dontCacheBustURLsMatching: /^assets\//,
      navigateFallback: null,
      inlineWorkboxRuntime: true,
      skipWaiting: true,
      clientsClaim: true,
      cleanupOutdatedCaches: true,
      sourcemap: false,
      runtimeCaching: [
        {
          urlPattern: /\/assets\/[^/?]+-[\w-]{8}\.\w+$/,
          handler: "CacheFirst",
          options: {
            cacheName: "assets",
            cacheableResponse: { statuses: [200] },
            expiration: { maxEntries: 300, maxAgeSeconds: 30 * 24 * 3600 },
          },
        },
      ],
    },
  });
}
