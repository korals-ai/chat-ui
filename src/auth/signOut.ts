import type { AuthContextProps } from "react-oidc-context";

import { forgetAccounts } from "@/auth/accountScope";
import { getSignInConfig, logoutUrl } from "@/auth/config";
import { clearCachedAssets } from "@/lib/appShell";

export async function signOut(
  auth: Pick<AuthContextProps, "user" | "removeUser">,
  returnTo: string,
): Promise<void> {
  const cfg = getSignInConfig();
  // removeUser() drops the stored user, so the ID token is read first.
  const idToken = auth.user?.id_token;
  forgetAccounts();
  await auth.removeUser();
  await clearCachedAssets();
  window.location.href = cfg ? logoutUrl(cfg, returnTo, idToken) : returnTo;
}
