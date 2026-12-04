import type { PublicConfig, SignInConfig } from "@/auth/config";
import { locale } from "@/i18n";

/** What every sign-in asks for: sub, the email and the profile. */
export const BASE_SCOPE = "openid email profile";

/**
 * The scope of a sign-in or a self sign-up. On a phone platform it adds the
 * phone scope: Keycloak then asks for a number and an SMS code at
 * registration and puts phone_number in the id token. The staff site's
 * config names no platform and keeps the base scope; an invitee's sign-up
 * (AcceptInvite) asks for BASE_SCOPE itself, since an invitee needs no
 * number.
 */
export function signInScope(cfg: SignInConfig): string {
  const platform = (cfg as Partial<PublicConfig>).platform;
  return platform?.sign_in_method === "phone"
    ? `${BASE_SCOPE} phone`
    : BASE_SCOPE;
}

/** ui_locales for the sign-in pages: the UI's own language, so the sign-in
 *  pages render in the UI's language. */
export function uiLocales(): string {
  return locale();
}
