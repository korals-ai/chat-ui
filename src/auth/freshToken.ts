import type { useAuth } from "react-oidc-context";

// A stored user whose access token has expired is not authenticated; its
// token is never sent, so a returning page waits for the silent renew instead
// of being refused as session_expired.
export function freshAccessToken(
  auth: Pick<ReturnType<typeof useAuth>, "isAuthenticated" | "user">,
): string | null {
  return auth.isAuthenticated ? (auth.user?.access_token ?? null) : null;
}
