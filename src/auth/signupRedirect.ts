import {
  UserManager,
  WebStorageStateStore,
  type UserManagerSettings,
} from "oidc-client-ts";

import type { PublicConfig } from "@/auth/config";
import { BASE_SCOPE, signInScope, uiLocales } from "@/auth/oidcScope";
import { appUrl } from "@/lib/basePath";

interface SignupOptions {
  login_hint?: string;
  /** An invitee's sign-up: no phone scope, so Keycloak asks for no number
   *  (an invitee needs none). */
  invitee?: boolean;
}

export function signupUserManagerSettings(
  cfg: PublicConfig,
  opts: SignupOptions = {},
): UserManagerSettings {
  return {
    authority: cfg.oidc_issuer,
    client_id: cfg.oidc_client_id,
    redirect_uri: appUrl("/auth/callback"),
    scope: opts.invitee ? BASE_SCOPE : signInScope(cfg),
    ui_locales: uiLocales(),
    response_type: "code",
    userStore: new WebStorageStateStore({ store: window.localStorage }),
    stateStore: new WebStorageStateStore({ store: window.localStorage }),
    metadataSeed: { authorization_endpoint: cfg.oidc_signup_url },
  };
}

export async function signupRedirect(
  cfg: PublicConfig,
  opts: SignupOptions = {},
): Promise<void> {
  const mgr = new UserManager(signupUserManagerSettings(cfg, opts));
  const extraQueryParams = opts.login_hint
    ? { login_hint: opts.login_hint }
    : undefined;
  await mgr.signinRedirect({ extraQueryParams });
}
