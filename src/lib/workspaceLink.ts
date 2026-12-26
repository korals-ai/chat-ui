import { routePath } from "@/lib/basePath";

// The route a link into the workspace opens in place, or null.
export function workspaceLinkTarget(href: string | undefined): string | null {
  if (!href) return null;
  try {
    const url = new URL(href, window.location.href);
    if (
      url.origin !== window.location.origin ||
      routePath(url.pathname) !== "/" ||
      url.search === ""
    ) {
      return null;
    }
    return `/${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
