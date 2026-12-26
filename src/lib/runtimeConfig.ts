import { isGlossaryKey, type Glossary } from "@/i18n/glossary";

import { withBase } from "./basePath";
import { parseBrandTheme, type BrandTheme } from "./brandTheme";

export interface ProductBranding {
  name: string;
  tagline: string;
  domain: string;
  appUrl: string;
  legalEntity: string;
  supportEmail: string;
  legalEmail: string;
  privacyEmail: string;
  logoUrl: string;
  faviconUrl: string;
  operatorAddress: string;
  serviceDescription: string;
  /** True: search engines are asked not to index this provider's addresses. */
  hideFromSearch: boolean;
}

export const DEFAULT_PRODUCT: ProductBranding = {
  name: "AI Assistant",
  tagline: "",
  domain: "",
  appUrl: "",
  legalEntity: "",
  supportEmail: "",
  legalEmail: "",
  privacyEmail: "",
  logoUrl: withBase("/logo.svg"),
  faviconUrl: "",
  operatorAddress: "",
  serviceDescription: "",
  hideFromSearch: false,
};

export interface ProductContent {
  emptyChatHeading: string;
  emptyChatSubtext: string;
  emptyChatQuickStarts: string[];
  /** The provider's Terms of Service, markdown; "" = not published. */
  termsOfService: string;
  /** The provider's Privacy Policy, markdown; "" = not published. */
  privacyPolicy: string;
}

export const DEFAULT_CONTENT: ProductContent = {
  emptyChatHeading: "",
  emptyChatSubtext: "",
  emptyChatQuickStarts: [],
  termsOfService: "",
  privacyPolicy: "",
};

interface UiOptions {
  activity: "full" | "summary";
  /** Connector names this install offers (e.g. ["slack"]); null = all. */
  connectors: string[] | null;
  /**
   * Full AG Grid experience (enterprise modules, integrated charts, column
   * chooser) on assistant tables. Provider data: the provider's
   * `brand.ui.proGrid` from public-config, off until the provider sets it.
   */
  proGrid: boolean;
  /**
   * AG Grid AI Toolkit on assistant tables (needs proGrid): a natural-language
   * request becomes grid state through a throwaway chat on the tenant's model.
   * Provider data: `brand.ui.aiToolkit`, off until the provider sets it.
   */
  aiToolkit: boolean;
  /** AG Grid Enterprise licence key for this install (no key = trial). */
  agGridLicense?: string;
}

export const DEFAULT_UI: UiOptions = {
  activity: "full",
  connectors: null,
  proGrid: false,
  aiToolkit: false,
};

/** The switches a provider's brand sets (public-config `brand.ui`), never
 *  config.json: one web release serves every provider address. */
const PROVIDER_UI_SWITCHES = ["proGrid", "aiToolkit"] as const;
type ProviderUiSwitches = Partial<
  Pick<UiOptions, (typeof PROVIDER_UI_SWITCHES)[number]>
>;

export interface RuntimeConfig {
  maxUploadSizeMb: number;
  /** The API origin: the page's own origin, since every provider address
   *  (and the staff host) carries the web app and its API together. A page
   *  served from localhost (the dev server, the phone app's local WebView)
   *  names it in config.json's `apiBaseUrl` instead. */
  apiBaseUrl: string;
  /** The provider this site serves, named by the address it was opened on
   *  (public-config's provider_slug); null on the staff site and until
   *  public-config has loaded. */
  providerSlug: string | null;
  /** The site is the install's staff site (platform staff, signing in with
   *  the platform login client), not a provider's. */
  staffSite: boolean;
  product: ProductBranding;
  content: ProductContent;
  /** The install's theme from config.json, replaced by the provider's own
   *  (public-config `theme`) when the provider has one. */
  theme: BrandTheme | null;
  ui: UiOptions;
  /** This install's words for the concept nouns, in its language (e.g.
   *  {"team": "crew", "teams": "crews"}); a noun not named keeps the
   *  catalog's word (src/i18n/glossary.ts). */
  glossary?: Partial<Glossary>;
  /** Per-currency display digits, by code (e.g. {"XYZ": 0}); a code not
   *  named uses Intl's own. Amounts stay in hundredths. */
  currencyMinorDigits: Readonly<Record<string, number>>;
}

const BRAND_DEFAULTS = {
  product: DEFAULT_PRODUCT,
  content: DEFAULT_CONTENT,
  ui: DEFAULT_UI,
};

let loaded: RuntimeConfig | null = null;
let inflight: Promise<RuntimeConfig> | null = null;

// Dev server only: `?profile=<name>` previews one dev profile per tab
// (vite-plugins/dev-config-json.ts). Kept in sessionStorage so it survives
// the sign-in redirect; a production build never reads it.
function devProfileQuery(): string {
  if (!import.meta.env.DEV) return "";
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("profile");
    if (fromUrl) window.sessionStorage.setItem("dev.profile", fromUrl);
    const profile = fromUrl ?? window.sessionStorage.getItem("dev.profile");
    return profile ? `?profile=${encodeURIComponent(profile)}` : "";
  } catch {
    return "";
  }
}

export class RuntimeConfigError extends Error {
  constructor(detail: string) {
    super(`/config.json: ${detail}`);
    this.name = "RuntimeConfigError";
  }
}

// A word goes into text nodes only, never markup or CSS; a key the glossary
// does not know, or a value that is not a short non-empty string, is a
// broken profile and fails the load.
function parseCurrencyMinorDigits(raw: unknown): Record<string, number> {
  if (raw === undefined) return {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new RuntimeConfigError(
      "currencyMinorDigits is not an object of currency codes",
    );
  }
  const out: Record<string, number> = {};
  for (const [code, digits] of Object.entries(raw)) {
    if (
      !/^[A-Z]{3}$/.test(code) ||
      typeof digits !== "number" ||
      !Number.isInteger(digits) ||
      digits < 0 ||
      digits > 2
    ) {
      throw new RuntimeConfigError(
        `currencyMinorDigits.${code} must be a three-letter code mapped to 0, 1 or 2`,
      );
    }
    out[code] = digits;
  }
  return out;
}

function parseGlossary(raw: unknown): Partial<Glossary> {
  if (raw === undefined) return {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new RuntimeConfigError("glossary is not an object of words");
  }
  const out: Partial<Glossary> = {};
  for (const [key, word] of Object.entries(raw)) {
    if (!isGlossaryKey(key)) {
      throw new RuntimeConfigError(`glossary.${key} is not a glossary noun`);
    }
    if (typeof word !== "string" || !word.trim() || word.length > 40) {
      throw new RuntimeConfigError(
        `glossary.${key} must be a word of 1-40 characters`,
      );
    }
    out[key] = word;
  }
  return out;
}

// A page on localhost is the dev server or the phone app's local WebView
// (https://localhost on Android, capacitor://localhost on iOS): its API is
// elsewhere, named by config.json. Every other page is served by a provider
// address or the staff host, which carries the API on the same origin.
function servedFromLocalhost(): boolean {
  const host = globalThis.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

// The API origin. Unset: the page's own origin, as on the platform's own
// copy, where every provider address carries the app and its API. Set: a
// koral's address, for a koral owner's own copy on its own address (the
// platform answers that page only once the koral lists its origin) or a page
// served from localhost (the dev server, the phone app). Plain http only for
// a page on this machine.
function apiOrigin(apiBaseUrl: unknown): string {
  if (apiBaseUrl === undefined) return globalThis.location.origin;
  if (typeof apiBaseUrl !== "string" || !/^https?:\/\/[^/]/.test(apiBaseUrl)) {
    throw new RuntimeConfigError(
      "apiBaseUrl must be an API origin, http(s)://…",
    );
  }
  if (apiBaseUrl.startsWith("http://") && !servedFromLocalhost()) {
    throw new RuntimeConfigError(
      "apiBaseUrl must be https:// on a page not served from localhost",
    );
  }
  return apiBaseUrl.replace(/\/+$/, "");
}

function parseRuntimeConfig(json: unknown): RuntimeConfig {
  if (typeof json !== "object" || json === null || Array.isArray(json)) {
    throw new RuntimeConfigError("is not a JSON object");
  }
  const raw = json as Partial<RuntimeConfig>;
  if (raw.providerSlug !== undefined) {
    throw new RuntimeConfigError(
      "providerSlug is not read: the address the site is opened on names its provider",
    );
  }
  const apiBaseUrl = apiOrigin(raw.apiBaseUrl);
  if (
    typeof raw.maxUploadSizeMb !== "number" ||
    !Number.isFinite(raw.maxUploadSizeMb) ||
    raw.maxUploadSizeMb <= 0
  ) {
    throw new RuntimeConfigError(
      "maxUploadSizeMb is required (the largest upload, in MB)",
    );
  }
  if (raw.staffSite !== undefined && typeof raw.staffSite !== "boolean") {
    throw new RuntimeConfigError("staffSite must be true or left out");
  }
  for (const key of PROVIDER_UI_SWITCHES) {
    if (raw.ui && key in raw.ui) {
      throw new RuntimeConfigError(
        `ui.${key} is not read: it is the provider's brand.ui.${key}`,
      );
    }
  }
  return {
    glossary: parseGlossary(raw.glossary),
    currencyMinorDigits: parseCurrencyMinorDigits(raw.currencyMinorDigits),
    apiBaseUrl,
    maxUploadSizeMb: raw.maxUploadSizeMb,
    providerSlug: null,
    staffSite: raw.staffSite === true,
    product: { ...DEFAULT_PRODUCT, ...(raw.product ?? {}) },
    content: { ...DEFAULT_CONTENT, ...(raw.content ?? {}) },
    theme: parseBrandTheme(raw.theme),
    ui: { ...DEFAULT_UI, ...(raw.ui ?? {}) },
  };
}

async function fetchRuntimeConfig(): Promise<RuntimeConfig> {
  let r: Response;
  try {
    r = await fetch(withBase(`/config.json${devProfileQuery()}`), {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (e) {
    throw new RuntimeConfigError(
      `unreachable (${e instanceof Error ? e.message : String(e)})`,
    );
  }
  if (!r.ok) throw new RuntimeConfigError(`HTTP ${r.status}`);
  let json: unknown;
  try {
    json = await r.json();
  } catch {
    throw new RuntimeConfigError("is not valid JSON");
  }
  return parseRuntimeConfig(json);
}

export async function loadRuntimeConfig(): Promise<RuntimeConfig> {
  if (loaded) return loaded;
  if (inflight) return inflight;
  inflight = fetchRuntimeConfig().then(
    (cfg) => {
      loaded = cfg;
      return cfg;
    },
    (err: unknown) => {
      inflight = null;
      console.error("chat-ui: could not load /config.json", err);
      throw err;
    },
  );
  return inflight;
}

function requireLoaded(): RuntimeConfig {
  if (!loaded) {
    throw new RuntimeConfigError("read before loadRuntimeConfig() resolved");
  }
  return loaded;
}

export function runtimeConfig(): RuntimeConfig | null {
  return loaded;
}

/** What the provider address answered in public-config: the provider it
 * serves and, when the provider has one, its own theme, which replaces the
 * install's from config.json. */
export function applyProviderSite(slug: string, theme: unknown): void {
  const base = requireLoaded();
  if (base.staffSite) {
    throw new RuntimeConfigError("the staff site serves no provider");
  }
  loaded = {
    ...base,
    providerSlug: slug,
    theme: parseBrandTheme(theme) ?? base.theme,
  };
}

// The provider's switches: booleans only; a key the brand leaves out keeps
// its default (off). Other brand.ui keys (computer) reach the app elsewhere.
function providerUiSwitches(raw: unknown): ProviderUiSwitches {
  if (typeof raw !== "object" || raw === null) return {};
  const out: ProviderUiSwitches = {};
  for (const key of PROVIDER_UI_SWITCHES) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value === "boolean") out[key] = value;
  }
  return out;
}

export function applyBrandOverride(
  brand?: {
    product?: Partial<ProductBranding>;
    content?: Partial<ProductContent>;
    ui?: unknown;
  },
  productName?: string,
): void {
  const nameFallback =
    productName && !brand?.product?.name ? { name: productName } : {};
  if (!brand?.product && !brand?.content && !brand?.ui && !productName) return;
  const base = requireLoaded();
  loaded = {
    ...base,
    product: { ...base.product, ...(brand?.product ?? {}), ...nameFallback },
    content: { ...base.content, ...(brand?.content ?? {}) },
    ui: { ...base.ui, ...providerUiSwitches(brand?.ui) },
  };
}

export function product(): ProductBranding {
  return (loaded ?? BRAND_DEFAULTS).product;
}

export function content(): ProductContent {
  return (loaded ?? BRAND_DEFAULTS).content;
}

export function ui(): UiOptions {
  return (loaded ?? BRAND_DEFAULTS).ui;
}

export function apiBaseUrl(): string {
  return requireLoaded().apiBaseUrl;
}

export function maxUploadSizeMb(): number {
  return requireLoaded().maxUploadSizeMb;
}

export function providerSlug(): string {
  const cfg = requireLoaded();
  if (cfg.staffSite) {
    throw new RuntimeConfigError("the staff site serves no provider");
  }
  if (cfg.providerSlug === null) {
    throw new RuntimeConfigError(
      "the provider is read before public-config named it",
    );
  }
  return cfg.providerSlug;
}

/** Whether this site is the install's staff site. */
export function isStaffSite(): boolean {
  return requireLoaded().staffSite;
}

export function wsBase(): string {
  return apiBaseUrl().replace(/^http/, "ws");
}
