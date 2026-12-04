import { create } from "zustand";

import { applyColorPalette } from "./colorThemes";

type Theme = "light" | "dark";
const KEY = "ui-theme";

function detectInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  const saved = window.localStorage.getItem(KEY);
  if (saved === "light" || saved === "dark") return saved;
  return "light";
}

function applyTheme(mode: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
  applyColorPalette(mode);
  syncThemeColor(root);
}

// The phone's status bar and the browser chrome take the canvas colour of
// the in-app theme, which the OS colour scheme does not know about.
function syncThemeColor(root: HTMLElement) {
  const canvas = getComputedStyle(root)
    .getPropertyValue("--color-background")
    .trim();
  if (!canvas) return;
  let meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]:not([media])',
  );
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
  }
  meta.content = canvas;
}

interface ThemeStore {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggle: () => void;
}

export const useTheme = create<ThemeStore>((set, get) => ({
  theme: detectInitialTheme(),
  setTheme: (theme) => {
    window.localStorage.setItem(KEY, theme);
    applyTheme(theme);
    set({ theme });
  },
  toggle: () => {
    const next: Theme = get().theme === "dark" ? "light" : "dark";
    get().setTheme(next);
  },
}));

// Re-paint after an install theme arrives (lib/brandTheme.ts via main.tsx).
export function reapplyTheme() {
  applyTheme(useTheme.getState().theme);
}

if (typeof document !== "undefined") {
  applyTheme(detectInitialTheme());
}
