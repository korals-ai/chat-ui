import { routePath } from "@/lib/basePath";

export function isCrossOriginHref(href: string | undefined): boolean {
  if (!href) return false;
  try {
    return (
      new URL(href, window.location.href).origin !== window.location.origin
    );
  } catch {
    return false;
  }
}

/** A link that would replace the app: another origin, or another page of the
 *  site the app is served under a path of. */
export function leavesApp(href: string | undefined): boolean {
  if (!href) return false;
  if (isCrossOriginHref(href)) return true;
  try {
    return routePath(new URL(href, window.location.href).pathname) === null;
  } catch {
    return false;
  }
}
