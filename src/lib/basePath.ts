// The path the app is served under: "" at the root of its address, or
// "/assistant" when it lives under a path of another site. The container
// writes it at start into the page's <meta name="base-path">
// (docker-entrypoint.d/40-render-config.sh), so one image serves both, and
// it is known before /config.json is fetched.
//
// The router knows it (main.tsx's basename): a <Link>, navigate() and
// useLocation() take and give a route path, without it. Everything handed to
// the browser itself (href, location, fetch, window.open, a sign-in return)
// goes through withBase or appUrl, and a path read from window.location
// through routePath.

export function basePath(doc: Document | undefined = globalThis.document) {
  const content = doc
    ?.querySelector<HTMLMetaElement>('meta[name="base-path"]')
    ?.getAttribute("content");
  return (content ?? "/").replace(/\/$/, "");
}

/** The browser path of a route path: "/billing" → "/assistant/billing". */
export function withBase(route: string): string {
  return `${basePath()}${route}`;
}

/** Where the app is served, as the koral lists it: its origin and the path. */
export function webAddress(): string {
  return `${window.location.origin}${basePath()}`;
}

/** A page of the app, as a whole address another site can send back to. */
export function appUrl(route: string): string {
  return `${webAddress()}${route}`;
}

/** The route path of a browser path, or null for a page outside the app. */
export function routePath(pathname: string): string | null {
  const base = basePath();
  if (pathname === base) return "/";
  return pathname.startsWith(`${base}/`) ? pathname.slice(base.length) : null;
}

/** The landing is /assistant/, with the slash: the router's basename and the
 *  service worker's scope both end in one. A page opened without it gets it
 *  before the router reads the address. */
export function addBaseSlash(win: Window = window): void {
  const { pathname, search, hash } = win.location;
  if (pathname !== "/" && pathname === basePath())
    win.history.replaceState(
      win.history.state,
      "",
      `${pathname}/${search}${hash}`,
    );
}
