// An install's visual theme, read from /config.json (`theme`). It is install
// data — the image ships no brand. Every value crosses a trust boundary into
// CSS, so only allow-listed shapes pass: #rrggbb colours, https:// or /path
// URLs, a plain font-family name. Anything else is dropped, never injected.

const THEME_ROLES = [
  "canvas",
  "surface",
  "subtle",
  "line",
  "ink",
  "muted",
  "link",
  "primary",
  "primaryInk",
  "soft",
  "positive",
  "negative",
  "banner",
  "bannerInk",
  "userBubble",
  "wallpaper",
  "wallpaperInk",
] as const;

export type ThemeRole = (typeof THEME_ROLES)[number];
export type ThemeRoles = Partial<Record<ThemeRole, string>>;

interface FontFaceSpec {
  url: string;
  weight: number;
}

export interface BannerLink {
  label: string;
  href: string;
  active: boolean;
}

export interface BrandTheme {
  lang: string | null;
  light: ThemeRoles;
  dark: ThemeRoles;
  font: { family: string; faces: FontFaceSpec[] } | null;
  markUrl: { light: string; dark: string } | null;
  /** A full-width app banner above the workspace, with links to the
   *  install's other pages. Absent: the plain top bar. */
  banner: { nav: BannerLink[] } | null;
  /** The install's own about page; `/about` sends the visitor there. Absent:
   *  the built-in page. */
  aboutUrl: string | null;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const FAMILY = /^[A-Za-z0-9][A-Za-z0-9 _-]{0,63}$/;
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;
// Same-origin path with nothing that can end a CSS url("...") string.
const SAFE_PATH = /^\/(?!\/)[^\s"'()\\<>]*$/;

export function safeAssetUrl(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 2048) return null;
  if (raw.startsWith("/")) return SAFE_PATH.test(raw) ? raw : null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function obj(raw: unknown): Record<string, unknown> | null {
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : null;
}

function roles(raw: unknown): ThemeRoles {
  const o = obj(raw);
  const out: ThemeRoles = {};
  if (!o) return out;
  for (const role of THEME_ROLES) {
    const v = o[role];
    if (typeof v === "string" && HEX.test(v)) out[role] = v;
  }
  return out;
}

function font(raw: unknown): BrandTheme["font"] {
  const o = obj(raw);
  if (!o || typeof o.family !== "string" || !FAMILY.test(o.family)) return null;
  const faces: FontFaceSpec[] = [];
  for (const f of Array.isArray(o.faces) ? o.faces : []) {
    const face = obj(f);
    const url = safeAssetUrl(face?.url);
    const weight = Number(face?.weight ?? 400);
    if (url && Number.isInteger(weight) && weight >= 100 && weight <= 900)
      faces.push({ url, weight });
  }
  return { family: o.family, faces };
}

function mark(raw: unknown): BrandTheme["markUrl"] {
  const single = safeAssetUrl(raw);
  if (single) return { light: single, dark: single };
  const o = obj(raw);
  const light = safeAssetUrl(o?.light);
  if (!light) return null;
  return { light, dark: safeAssetUrl(o?.dark) ?? light };
}

function banner(raw: unknown): BrandTheme["banner"] {
  const o = obj(raw);
  if (!o) return null;
  const nav: BannerLink[] = [];
  for (const item of Array.isArray(o.nav) ? o.nav.slice(0, 8) : []) {
    const link = obj(item);
    const href = safeAssetUrl(link?.href);
    const label = typeof link?.label === "string" ? link.label.trim() : "";
    if (href && label && [...label].length <= 40)
      nav.push({ label, href, active: link?.active === true });
  }
  return { nav };
}

/** The install's banner links, then the ones `/api/me` names for this account
 *  alone, held to the same URL and label rules. */
export function bannerLinks(nav: BannerLink[], account: unknown): BannerLink[] {
  return [...nav, ...(banner({ nav: account })?.nav ?? [])];
}

export function parseBrandTheme(raw: unknown): BrandTheme | null {
  const o = obj(raw);
  if (!o) return null;
  return {
    lang: typeof o.lang === "string" && LANG.test(o.lang) ? o.lang : null,
    light: roles(o.light),
    dark: roles(o.dark),
    font: font(o.font),
    markUrl: mark(o.markUrl),
    banner: banner(o.banner),
    aboutUrl: safeAssetUrl(o.aboutUrl),
  };
}

const FALLBACK_STACK =
  'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Tahoma, sans-serif';

// Document-level effects only; colours go through colorThemes.ts so the
// light/dark toggle re-applies them.
export function applyBrandDocument(theme: BrandTheme): void {
  const root = document.documentElement;
  if (theme.lang) root.lang = theme.lang;
  if (!theme.font) return;
  const { family, faces } = theme.font;
  if (typeof FontFace !== "undefined" && document.fonts) {
    for (const f of faces) {
      const face = new FontFace(family, `url("${f.url}")`, {
        weight: String(f.weight),
        display: "swap",
      });
      document.fonts.add(face);
      void face.load().catch(() => {
        console.warn(`theme font ${family} ${f.weight} failed to load`);
      });
    }
  }
  const stack = `"${family}", ${FALLBACK_STACK}`;
  root.style.setProperty("--font-body", stack);
  // Headings use the same family: a display face without the profile's
  // script falls back to the system font (heavy, mismatched RTL script).
  root.style.setProperty("--font-display", stack);
}
