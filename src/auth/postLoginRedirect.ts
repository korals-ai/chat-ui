export const POST_LOGIN_REDIRECT_KEY = "postLoginRedirect";

/** The page to open after sign-in, as a route path. */
export function rememberPostLoginRedirect(route: string): void {
  sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, route);
}

export function takePostLoginRedirect(): string {
  const stored = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
  sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
  return sameOriginPath(stored);
}

/** An invite's page (`/invite/<token>`), which accepts the invite itself. */
export function isInvitePath(path: string): boolean {
  return /^\/invite\/[^/?#]+$/.test(path);
}

export function sameOriginPath(href: string | null): string {
  if (!href) return "/";
  try {
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}
