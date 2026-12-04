import type { PhoneRule } from "@/auth/phoneNumber";
import { t } from "@/i18n";
import {
  apiBaseUrl,
  type ProductBranding,
  type ProductContent,
} from "@/lib/runtimeConfig";

/** What a sign-in starts from: the OIDC client and its logout URL. */
export interface SignInConfig {
  oidc_issuer: string;
  oidc_client_id: string;
  oidc_logout_url: string;
}

export interface PublicConfig extends SignInConfig {
  oidc_signup_url: string;
  stripe_publishable_key: string;
  terms_version: string;
  /** The provider's own top-up page; empty when it sells credit through the platform. */
  topup_url?: string;
  brand?: {
    product?: Partial<ProductBranding>;
    content?: Partial<ProductContent>;
  };
  product_name?: string;
  /** The provider the address this page was opened on serves. */
  provider_slug: string;
  /** The provider's main address, https://<main name>.<platform domain>. */
  address: string;
  /** The platform the provider belongs to; `sign_in_method` "phone" asks
   *  for the phone scope and a verified mobile number before a self
   *  sign-up, from the country `phone_rule` names (null on email). */
  platform: {
    slug: string;
    display_name: string;
    sign_in_method: "email" | "phone";
    phone_rule: PhoneRule | null;
  };
  /** The provider's own theme (config.json's `theme` shape); null when it
   *  has none and the install's theme applies. */
  theme: unknown;
}

let _cfg: PublicConfig | null = null;

const PUBLIC_CONFIG_TIMEOUT_MS = 15_000;

export async function fetchPublicConfig(): Promise<PublicConfig> {
  // No ?provider=: the address the page was opened on names its provider,
  // and the sign-in it answers (oidc_issuer) is on that same host.
  const url = `${apiBaseUrl()}/api/public-config`;
  let r: Response;
  try {
    r = await fetch(url, {
      signal: AbortSignal.timeout(PUBLIC_CONFIG_TIMEOUT_MS),
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "TimeoutError") {
      throw new Error(t("accountBootApiTimedOut"));
    }
    throw e;
  }
  if (!r.ok) throw new Error(`public-config fetch failed: ${r.status}`);
  const cfg = (await r.json()) as PublicConfig;
  const missing: string[] = REQUIRED_FIELDS.filter((k) => !cfg[k]);
  // Fails loudly on an identity that does not send it yet: a phone
  // platform must never quietly sign people up by email.
  const method = cfg.platform?.sign_in_method;
  if (method !== "email" && method !== "phone") {
    missing.push("platform.sign_in_method");
  }
  // A phone platform names the country it accepts; the app never guesses
  // one.
  const rule = cfg.platform?.phone_rule;
  if (
    method === "phone" &&
    !(rule?.calling_code && rule.mobile_pattern && rule.example)
  ) {
    missing.push("platform.phone_rule");
  }
  if (missing.length > 0) {
    throw new Error(`public-config is missing ${missing.join(", ")}`);
  }
  _cfg = cfg;
  return cfg;
}

const REQUIRED_FIELDS = [
  "oidc_issuer",
  "oidc_client_id",
  "oidc_logout_url",
  "oidc_signup_url",
  "terms_version",
  "provider_slug",
] as const;

export function getPublicConfig(): PublicConfig | null {
  return _cfg;
}

let _platformCfg: SignInConfig | null = null;

/** The staff site's sign-in config: identity's GET /api/platform/config, the
 * platform login client (the staff site has no provider, so no
 * public-config). */
export async function fetchPlatformConfig(): Promise<SignInConfig> {
  let r: Response;
  try {
    r = await fetch(`${apiBaseUrl()}/api/platform/config`, {
      signal: AbortSignal.timeout(PUBLIC_CONFIG_TIMEOUT_MS),
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "TimeoutError") {
      throw new Error(t("accountBootApiTimedOut"));
    }
    throw e;
  }
  if (!r.ok) throw new Error(`platform config fetch failed: ${r.status}`);
  const cfg = (await r.json()) as SignInConfig;
  const missing = SIGN_IN_FIELDS.filter((k) => !cfg[k]);
  if (missing.length > 0) {
    throw new Error(`platform config is missing ${missing.join(", ")}`);
  }
  _platformCfg = cfg;
  return cfg;
}

const SIGN_IN_FIELDS = [
  "oidc_issuer",
  "oidc_client_id",
  "oidc_logout_url",
] as const;

/** The sign-in config this site booted with: the provider's or the staff
 * site's. */
export function getSignInConfig(): SignInConfig | null {
  return _cfg ?? _platformCfg;
}

export function publicConfig(): PublicConfig {
  if (!_cfg) throw new Error("public-config read before it loaded");
  return _cfg;
}

const RETURN_TO_PLACEHOLDER = "{return_to}";
const ID_TOKEN_HINT_PLACEHOLDER = "{id_token_hint}";

export function logoutUrl(
  cfg: SignInConfig,
  returnTo: string,
  idToken: string | undefined,
): string {
  const url = cfg.oidc_logout_url.replace(
    RETURN_TO_PLACEHOLDER,
    encodeURIComponent(returnTo),
  );
  if (!url.includes(ID_TOKEN_HINT_PLACEHOLDER)) return url;
  if (idToken) {
    return url.replace(ID_TOKEN_HINT_PLACEHOLDER, encodeURIComponent(idToken));
  }
  return withoutQueryParamsValued(url, ID_TOKEN_HINT_PLACEHOLDER);
}

// No ID token to send: drop the hint parameter rather than send an empty or
// literal one, which the IdP rejects. It then asks the user to confirm.
function withoutQueryParamsValued(url: string, value: string): string {
  const queryStart = url.indexOf("?");
  if (queryStart < 0) return url;
  const kept = url
    .slice(queryStart + 1)
    .split("&")
    .filter((pair) => pair.slice(pair.indexOf("=") + 1) !== value);
  const base = url.slice(0, queryStart);
  return kept.length > 0 ? `${base}?${kept.join("&")}` : base;
}
