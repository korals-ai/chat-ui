import type { ReactNode } from "react";

import { BrandMark } from "@/components/BrandMark";
import { t, uiDir } from "@/i18n";
import type { BannerLink } from "@/lib/brandTheme";
import { product } from "@/lib/runtimeConfig";
import { cn } from "@/lib/utils";

// Full-width app banner (install theme `banner`). The mark, product name and
// the install's links sit at the right edge in one order for every language,
// read from the right, the first link next to the name. The account sits
// beside the mark in a left-to-right install and alone at the left edge in a
// right-to-left one (uiDir). Only the text inside each piece follows its own
// direction.
// The account control inherits the banner ink through the local token
// overrides. One row on every width: on a phone the name is screen-reader
// only and the links scroll sideways if they still overflow.
export function AppBanner({
  nav,
  children,
}: {
  nav: BannerLink[];
  children: ReactNode;
}) {
  const rtl = uiDir() === "rtl";
  const account = (
    <div
      data-testid="app-banner-account"
      className={cn("flex shrink-0", rtl && "ms-auto")}
    >
      <div dir="ltr" className="flex items-center gap-2">
        {children}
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
          "--color-text-muted":
            "color-mix(in srgb, var(--color-banner-ink) 88%, transparent)",
          "--color-surface-2":
            "color-mix(in srgb, var(--color-banner-ink) 14%, transparent)",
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
        className="flex h-10 items-center gap-4 px-3 sm:gap-6 sm:px-4"
      >
        {!rtl && account}
        <a
          href="/"
          data-testid="app-banner-mark"
          className="flex shrink-0 items-center gap-2"
        >
          <BrandMark size={22} onDark />
          <span
            dir="auto"
            className="text-[15px] font-medium text-[var(--color-banner-ink)] max-sm:sr-only"
          >
            {product().name}
          </span>
        </a>
        <nav
          aria-label={t("mainNav")}
          className="flex h-full min-w-0 items-center gap-4 overflow-x-auto sm:gap-6"
        >
          {nav.map((link) => (
            <a
              key={link.href + link.label}
              href={link.href}
              aria-current={link.active ? "page" : undefined}
              className={cn(
                "relative flex h-full shrink-0 items-center text-[13px] whitespace-nowrap transition-colors",
                link.active
                  ? "font-medium text-[var(--color-banner-ink)] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[var(--color-banner-ink)]"
                  : "text-[var(--color-text-muted)] hover:text-[var(--color-banner-ink)]",
              )}
            >
              <bdi dir="auto">{link.label}</bdi>
            </a>
          ))}
        </nav>
        {rtl && account}
      </div>
    </header>
  );
}
