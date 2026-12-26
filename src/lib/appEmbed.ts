import type { AppAccess } from "@/lib/apps";
import { routePath } from "@/lib/basePath";

// A tenant app shown inside the chat:
// an iframe on the app's own host. A private app's frame gets its pass from
// an embed ticket the chat mints; the frame itself never signs in.

export interface ViewedApp {
  slug: string;
  host: string;
  url: string;
  access: AppAccess;
  // The path and query the frame opens: "/" for the app's root, or the
  // state the agent showed (show_app).
  path: string;
}

// The address a frame (or a new tab) opens. A public app: its own host at
// the path (its host routes nothing to identity). A private app: the pass
// start on its host, with web=<this page's origin> and return=<the path>; a
// browser holding the host's pass goes straight on to the path, and one with
// no pass signs in on this page's address (identity keeps web only when it is
// one of the provider's addresses), not on the provider's main address, which
// may be another site the member is not signed in on and the chat's frame
// may not show. web comes first: return takes the rest of the query.
export function appHref(
  app: Pick<ViewedApp, "host" | "path" | "access">,
  web: string = window.location.origin,
): string {
  if (app.access === "public") return `https://${app.host}${app.path}`;
  return `https://${app.host}/.well-known/app-pass/start?web=${encodeURIComponent(web)}&return=${encodeURIComponent(app.path)}`;
}

// appHref for an app's address as the API gives it (https://<host>/).
export function appUrlHref(
  app: { url: string; access: AppAccess },
  web: string = window.location.origin,
): string {
  const u = new URL(app.url);
  return appHref(
    { host: u.host, path: `${u.pathname}${u.search}`, access: app.access },
    web,
  );
}

// What the frame may do: run the app with its own origin (its cookies, its
// requests), submit forms, open links in a normal tab and download. Never
// navigate the chat itself (a look-alike sign-in page), never ask for
// storage access (it cannot help on an app host).
export const APP_FRAME_SANDBOX =
  "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads";
export const APP_FRAME_ALLOW = "fullscreen; clipboard-write";

export const NEEDS_PASS = "app-pass:needs-pass";

// A needs-pass this soon after the frame was handed a pass means the browser
// dropped the pass's cookie (no partitioned cookies in a frame: Safari before
// 26.2); later, the frame's renew session ran out and a new ticket helps.
export const PASS_STICK_WINDOW_MS = 60_000;

function framed(win: Window): boolean {
  try {
    return win.parent !== win;
  } catch {
    return true;
  }
}

// The web app's own /app-pass, loaded inside the chat's app frame: a private
// app's frame lands there when it has no pass. It must not sign in or mint a
// ticket in the frame (the parent owns that, and an endless sign-in loop is
// what a frame that mints on its own would do), only tell the parent.
export function isFramedAppPass(win: Window): boolean {
  return routePath(win.location.pathname) === "/app-pass" && framed(win);
}

export function tellParentNeedsPass(win: Window): void {
  win.parent.postMessage({ type: NEEDS_PASS }, win.location.origin);
}

// Only the frame the viewer mounted, showing a page of the chat's own origin,
// may ask; whatever host the message names is ignored, since an app can send
// its own frame to /app-pass?host=<another app>.
export function isNeedsPass(
  event: Pick<MessageEvent, "origin" | "source" | "data">,
  frame: Window | null | undefined,
  ownOrigin: string,
): boolean {
  if (frame == null || event.source !== frame || event.origin !== ownOrigin)
    return false;
  const data: unknown = event.data;
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { type?: unknown }).type === NEEDS_PASS
  );
}

type NeedsPassStep = "mint" | "fallback";

export function onNeedsPass(
  lastMintAt: number | null,
  now: number,
): NeedsPassStep {
  return lastMintAt !== null && now - lastMintAt < PASS_STICK_WINDOW_MS
    ? "fallback"
    : "mint";
}

type OpenAppListener = (app: ViewedApp) => void;

const listeners = new Set<OpenAppListener>();

export function subscribeOpenApp(fn: OpenAppListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function openAppInViewer(app: ViewedApp): void {
  for (const fn of listeners) fn(app);
}
