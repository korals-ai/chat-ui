import type { ReactNode } from "react";
import { Moon, Sun } from "lucide-react";

import { BrandMark } from "@/components/BrandMark";
import { t, uiDir } from "@/i18n";
import { withBase } from "@/lib/basePath";
import type { BannerLink } from "@/lib/brandTheme";
import { product } from "@/lib/runtimeConfig";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

// Banner ink at a given strength, for the dimmed and translucent pieces.
const ink = (percent: number) =>
  `color-mix(in srgb, var(--color-banner-ink) ${percent}%, transparent)`;

// Full-width app banner (install theme `banner`). The mark, product name and
// the install's links sit at the right edge in one order for every language,
// read from the right, the first link next to the name. The account sits
// beside the mark in a left-to-right install and alone at the left edge in a
// right-to-left one (uiDir). Only the text inside each piece follows its own
// direction.
// The account control inherits the banner ink through the local token
// overrides. One row on every width: on a phone the name is screen-reader
// only and the links scroll sideways if they still overflow.
// Beside the links: a place not built yet ("soon") is shown dimmed and is not
// a link, from the lg width up; a search entry is a box after the links that
// sends its text as q to its address (a GET form, a new page), and makes the
// row 44px instead of 40. `themeToggle` adds a theme button to the account.
export function AppBanner({
  nav,
  themeToggle = false,
  children,
}: {
  nav: BannerLink[];
  themeToggle?: boolean;
  children: ReactNode;
}) {
  const rtl = uiDir() === "rtl";
  const theme = useTheme((s) => s.theme);
  const toggleTheme = useTheme((s) => s.toggle);
  const searches = nav.filter((entry) => entry.kind === "search");
  const account = (
    <div
      data-testid="app-banner-account"
      className={cn("flex shrink-0", rtl && "ms-auto")}
    >
      <div dir="ltr" className="flex items-center gap-2">
        {children}
        {themeToggle && (
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? t("lightMode") : t("darkMode")}
            title={theme === "dark" ? t("lightMode") : t("darkMode")}
            className="flex size-[28px] items-center justify-center rounded text-[var(--banner-ink-70)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-banner-ink)]"
          >
            {theme === "dark" ? (
              <Sun className="size-[16px]" />
            ) : (
              <Moon className="size-[16px]" />
            )}
          </button>
        )}
      </div>
    </div>
  );
  return (
    <header
      data-testid="app-banner"
      className="shrink-0 bg-[var(--color-banner)] text-[var(--color-banner-ink)]"
      style={
        {
          "--color-text": "var(--color-banner-ink)",
          "--color-text-muted": ink(88),
          "--color-surface-2": ink(14),
          "--banner-ink-10": ink(10),
          "--banner-ink-15": ink(15),
          "--banner-ink-20": ink(20),
          "--banner-ink-40": ink(40),
          "--banner-ink-50": ink(50),
          "--banner-ink-60": ink(60),
          "--banner-ink-70": ink(70),
          "--color-login-ink": "var(--color-banner-ink)",
          // A filled accent control (Sign up) inverts on the banner: an accent
          // equal to a coloured banner would erase the button's shape.
          "--color-accent": "var(--color-banner-ink)",
          "--color-accent-foreground": "var(--color-banner)",
        } as React.CSSProperties
      }
    >
      <div
        dir="rtl"
        className={cn(
          "flex items-center gap-1.5 px-2 sm:gap-5 sm:px-4",
          // The root is 14px here, so a site header's 44px row is set in px.
          searches.length > 0 ? "h-[44px]" : "h-10",
        )}
      >
        {!rtl && account}
        <a
          href={withBase("/")}
          data-testid="app-banner-mark"
          className="flex shrink-0 items-center gap-2"
        >
          <BrandMark size={22} onDark />
          <span
            dir="auto"
            className="text-[13px] font-semibold text-[var(--color-banner-ink)] max-sm:sr-only"
          >
            {product().name}
          </span>
        </a>
        <nav
          aria-label={t("mainNav")}
          className="flex h-full min-w-0 items-center gap-2 overflow-x-auto sm:gap-[20px]"
        >
          {nav.map((entry) =>
            entry.kind === "link" ? (
              <a
                key={entry.href + entry.label}
                href={entry.href}
                aria-current={entry.active ? "page" : undefined}
                className={cn(
                  "relative flex h-full shrink-0 items-center text-xs whitespace-nowrap transition-colors",
                  entry.active
                    ? "font-medium text-[var(--color-banner-ink)] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[var(--color-banner-ink)]"
                    : "text-[var(--color-text-muted)] hover:text-[var(--color-banner-ink)]",
                )}
              >
                <bdi dir="auto">{entry.label}</bdi>
              </a>
            ) : entry.kind === "soon" ? (
              <span
                key={"soon" + entry.label}
                aria-disabled="true"
                className="hidden h-full shrink-0 items-center text-xs whitespace-nowrap text-[var(--banner-ink-40)] lg:flex"
              >
                <bdi dir="auto">{entry.label}</bdi>
              </span>
            ) : null,
          )}
        </nav>
        {searches.map((entry) => (
          <form
            key={entry.href + entry.label}
            role="search"
            method="get"
            action={entry.href}
            className="max-w-[380px] min-w-[88px] flex-1"
          >
            <input
              type="search"
              name="q"
              required
              dir="auto"
              aria-label={entry.label}
              placeholder={entry.label}
              autoComplete="off"
              className="h-[28px] w-full rounded-[6px] border border-[var(--banner-ink-20)] bg-[var(--banner-ink-10)] px-[12px] text-xs text-[var(--color-banner-ink)] placeholder:text-[var(--banner-ink-60)] focus:border-[var(--banner-ink-50)] focus:bg-[var(--banner-ink-15)] focus:outline-none"
            />
          </form>
        ))}
        {rtl && account}
      </div>
    </header>
  );
}
