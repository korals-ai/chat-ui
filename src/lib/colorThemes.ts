import type { ThemeRole, ThemeRoles } from "./brandTheme";

interface ColorPalette {
  background: string;
  foreground: string;
  card: string;
  popover: string;
  primary: string;
  primaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentHover: string;
  border: string;
  ring: string;
  destructive: string;
}

// The default palette, in step with src/index.css: neutral surfaces,
// hairline borders, one accent; dark is a deep neutral, not navy.
const LIGHT: ColorPalette = {
  background: "#ffffff",
  foreground: "#18181b",
  card: "#f7f7f8",
  popover: "#efeff1",
  primary: "#2563eb",
  primaryForeground: "#ffffff",
  muted: "#f4f4f5",
  mutedForeground: "#5f5f67",
  accent: "#eff4ff",
  accentHover: "#1d4ed8",
  border: "#e6e6e9",
  ring: "#2563eb",
  destructive: "#dc2626",
};

const DARK: ColorPalette = {
  background: "#111113",
  foreground: "#ededef",
  card: "#18181a",
  popover: "#222225",
  primary: "#6d9cf5",
  primaryForeground: "#0b0b0d",
  muted: "#1c1c1f",
  mutedForeground: "#a1a1aa",
  accent: "#1b2742",
  accentHover: "#93b4f8",
  border: "#2a2a2e",
  ring: "#6d9cf5",
  destructive: "#f87171",
};

// An install theme's role -> the CSS tokens it drives (lib/brandTheme.ts).
const ROLE_TOKENS: Record<ThemeRole, string[]> = {
  canvas: ["--color-background"],
  surface: ["--color-surface"],
  subtle: ["--color-surface-2"],
  line: ["--color-border"],
  ink: ["--color-text"],
  muted: ["--color-text-dim"],
  link: ["--color-accent"],
  primary: ["--color-primary"],
  primaryInk: ["--color-primary-foreground", "--color-accent-foreground"],
  soft: ["--color-soft"],
  positive: ["--color-positive"],
  negative: ["--color-negative"],
  banner: ["--color-banner"],
  bannerInk: ["--color-banner-ink"],
  userBubble: ["--color-user-bubble"],
  wallpaper: ["--color-wallpaper"],
  wallpaperInk: ["--color-wallpaper-ink"],
};

let overrides: { light: ThemeRoles; dark: ThemeRoles } = {
  light: {},
  dark: {},
};

export function setPaletteOverrides(light: ThemeRoles, dark: ThemeRoles) {
  overrides = { light, dark };
}

export function applyColorPalette(mode: "light" | "dark") {
  const palette = mode === "dark" ? DARK : LIGHT;
  const root = document.documentElement;

  root.style.setProperty("--background", palette.background);
  root.style.setProperty("--foreground", palette.foreground);
  root.style.setProperty("--card", palette.card);
  root.style.setProperty("--card-foreground", palette.foreground);
  root.style.setProperty("--popover", palette.popover);
  root.style.setProperty("--popover-foreground", palette.foreground);
  root.style.setProperty("--primary", palette.primary);
  root.style.setProperty("--primary-foreground", palette.primaryForeground);
  root.style.setProperty("--secondary", palette.popover);
  root.style.setProperty("--secondary-foreground", palette.foreground);
  root.style.setProperty("--muted", palette.muted);
  root.style.setProperty("--muted-foreground", palette.mutedForeground);
  root.style.setProperty("--accent", palette.accent);
  root.style.setProperty("--accent-foreground", palette.foreground);
  root.style.setProperty("--destructive", palette.destructive);
  root.style.setProperty("--border", palette.border);
  root.style.setProperty("--input", palette.border);
  root.style.setProperty("--ring", palette.ring);

  root.style.setProperty("--color-background", palette.background);
  root.style.setProperty("--color-surface", palette.card);
  root.style.setProperty("--color-surface-2", palette.popover);
  root.style.setProperty("--color-text", palette.foreground);
  root.style.setProperty("--color-text-dim", palette.mutedForeground);
  root.style.setProperty("--color-accent", palette.primary);
  root.style.setProperty("--color-accent-hover", palette.accentHover);
  root.style.setProperty("--color-border", palette.border);

  for (const role of Object.keys(ROLE_TOKENS) as ThemeRole[]) {
    const value = overrides[mode][role];
    for (const token of ROLE_TOKENS[role]) {
      if (value) root.style.setProperty(token, value);
      else if (!LEGACY_TOKENS.has(token)) root.style.removeProperty(token);
    }
  }
  // A theme names no hover colour: hover moves the link colour toward the
  // ink, which darkens it on light and lightens it on dark.
  if (overrides[mode].link) {
    root.style.setProperty(
      "--color-accent-hover",
      "color-mix(in srgb, var(--color-accent) 82%, var(--color-text))",
    );
  }
}

// Tokens the default palette above already writes; an override that is
// absent must leave them as written, not remove them.
const LEGACY_TOKENS = new Set([
  "--color-background",
  "--color-surface",
  "--color-surface-2",
  "--color-text",
  "--color-text-dim",
  "--color-accent",
  "--color-accent-hover",
  "--color-border",
]);
