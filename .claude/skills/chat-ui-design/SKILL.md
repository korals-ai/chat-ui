---
name: chat-ui-design
description: House design rules for this web app (chat-ui, the React app) — tokens, brand neutrality, the bilingual one-geometry rule, mobile (iPhone/Android), motion, copy, and the look-at-it loop on the dev server. Use before any visual or layout change in it, when reviewing one, or when asked to make the UI more beautiful, minimal, modern, mobile-friendly or RTL-correct.
---

# Designing chat-ui

chat-ui is a workspace people spend hours in, in English and right-to-left
languages, on a
desktop, an iPhone and an Android phone, under each Provider's brand. Calm,
dense and minimal wins over decorative. Spend boldness in one place.

## 1. Tokens are the only source of look

- Colour, radius, shadow (elevation), type steps and motion
  durations/easings come from the `@theme` block and the `html.dark` block in
  `src/index.css`. Read that file; don't copy its values here
  or into components.
- In components use the token utilities (`bg-background`, `text-foreground`,
  `border-border`, …) or `var(--color-*)`. A raw hex, a one-off
  `shadow-[…]`, a new radius or a `transition: all` is a defect. If a token is
  missing, add it to `index.css` first. (shadcn skill; ui-ux-pro-max
  "Raw hex in components")
- Keep every existing token name. Install themes write them at runtime
  (`lib/brandTheme.ts` → `lib/colorThemes.ts`), so renaming one silently drops
  a Provider's colour.
- 14px is the base size, on purpose (comment in `index.css`). Adjust the
  scale, not the root.
- Messages and the composer read at `text-lead` (15px); Persian and Arabic at
  `text-lead-rtl` (16px). Text never goes below 12px (`text-caption`); no
  half-pixel sizes. `tests/typographyTokens.test.ts` enforces both.
- Dark mode is checked on its own, not assumed from light mode. Body text and
  placeholders stay ≥ 4.5:1 in both themes. (impeccable craft floor;
  ui-ux-pro-max)

## 2. Brand-neutral

- The image ships no brand. Product name, mark, colours, font, landing
  heading, subtext and quick starts are install data
  (`/config.json` `theme` + the provider's content, `lib/runtimeConfig.ts`).
  Without a heading the new chat shows one neutral i18n greeting, never a
  product name. Never hardcode brand copy or a brand colour to make a
  screenshot look better. Preview with a dev profile instead (§7).
- UI copy lives in the i18n dictionaries (`src/i18n/en.ts`, `fa.ts` and the
  per-area folders). Every new string gets both languages.

## 3. One geometry, direction per piece of text

The shell (sidebar, header, viewer, composer chrome) has one layout for every
install and language, as in Telegram, WhatsApp and Gmail. The document never
flips to `dir="rtl"`. Each piece of text decides its own direction:

- Messages, each markdown block (p, li, headings, quotes, table cells), chat
  titles, file names and inputs get `dir="auto"` (or the helper that
  skips leading digits and punctuation), or are wrapped in `<bdi>`.
- Code, URLs, emails, phone numbers and identifiers are always `dir="ltr"`.
  (arabic-ready; vibefarsiui)
- Persian and Arabic text: `letter-spacing: 0`, no uppercase or italic, real
  bold weights, line-height ~1.8 against ~1.5 for Latin, one step larger when
  it sits beside Latin. (arabic-ready; RTL Styling 101; vibefarsiui)
- Keep the zero-width non-joiner (U+200C) through every sanitiser, truncation
  and markdown step. Truncate with CSS `line-clamp`/`truncate`, never with
  `slice()`, which cuts letters mid-join. Treat ی/ي and ک/ك as the same letter
  in search, but store what was typed. (impeccable `harden.md`; vibefarsiui)
- Locale digits, dates and calendars come from `Intl` with the UI locale
  (`intlLocale()`) at display time only. Payloads, URLs and form values keep Latin digits.
  `tabular-nums` for numbers that line up. (impeccable; Vercel guidelines)
- Mirror only directional icons that sit in a piece of RTL text: send, back,
  chevrons. Never mirror ×, check, search, clock or download. (arabic-ready)
- Default Arabic-script face: the bundled open font in the `--font-body`
  fallback (see `index.css`). An install's `theme.font` overrides it.

## 4. Mobile: iPhone Safari and Android Chrome

Details and the reason for each rule are in `emil-mobile-native`. The floor:

- `viewport-fit=cover` plus `env(safe-area-inset-*)` on the header, the
  composer and sheets, written as `calc(… + env(safe-area-inset-bottom, 0px))`.
  Without the meta tag, every inset is 0.
- `100dvh` for the app shell, never `100vh`. No `vh` paddings for layout.
- Touch targets at least 44px (iOS) or 48px (Android), with 8px between
  neighbours. Send and voice must never sit close enough to be hit by mistake.
  (ui-ux-pro-max; Material 3)
- Inputs compute to ≥ 16px on touch, or iOS zooms. Never disable zoom.
  `enterkeyhint="send"` on the composer.
- `overscroll-behavior: contain` on the thread, the sidebar and sheets.
  `-webkit-tap-highlight-color: transparent`, with an `:active` state on
  every tappable element instead.
- Hover styles only for a hover-capable pointer (Tailwind v4 `hover:` already
  does this). Every hover-revealed action also needs a touch path (a ⋮ menu or
  long-press).
- One `theme-color` per colour scheme, matching the header.
- The composer sits in the thumb zone (bottom) on phones, landing included.
- Emulation is a proxy. Say which checks still need a real phone.

## 5. Motion

Values and recipes: `emil-animate`. Review: `emil-review-animations`.

- Animate only to show what changed after an action (open, expand, confirm).
  No entrance choreography on app screens. Nothing animates on
  keyboard-triggered or very frequent actions: send, ⌘K, switching chats.
- UI motion under 300ms, ease-out (the token curve), named properties only,
  `transform`/`opacity` only. Enter from `scale(0.95)` plus fade, never
  `scale(0)`. Popovers grow from their trigger.
- `prefers-reduced-motion`: gentler, not none. Keep opacity, drop movement.

## 6. Minimal, not templated

Things that make a screen read as generated (anthropic-frontend-design;
impeccable; taste-skill; huashu-design):

- ALL-CAPS or eyebrow labels above headings; one word in a headline recoloured.
- Gradient text, purple or indigo washes, glows on everything.
- Identical cards with the same grey shadow; cards nested in cards; a
  coloured left border on cards.
- Emoji standing in for icons. Use one icon set (lucide) with one stroke
  width.
- `01 / 02 / 03` markers on content that isn't a sequence; `→` tails on
  buttons; `A · B · C` meta strings.
- A divider where spacing would do; more than ~5 type sizes on one screen.

Prefer:

- Fewer borders and more whitespace. Quiet ghost icon buttons (32px on
  desktop, 44px on touch). One header row. A soft active pill.
- Body measure of about 65–75ch in messages. More space above a heading than
  below it.
- Theme the details too: text selection, caret, focus ring
  (`:focus-visible`) and scrollbars all use tokens.

Copy (anthropic-frontend-design; Vercel guidelines):

- Sentence case. A button names exactly what it does, and the result says the
  same word ("Share" → "Link copied").
- Errors say what happened and what to do, without apologising.
- An empty screen invites an action.
- Use `…`, not `...`, and loading text ends with `…`.

## 7. Look at it: the loop

Run the app locally against the e2e mock (no cluster, no sign-in), from the
app's folder. These are local processes, no Docker. The mock and the e2e
specs stay in the platform's source; a published copy has no `e2e/`, so
there point `VITE_API_URL` at your koral's address and skip the mock steps.

```bash
node e2e/mock/server.mjs &              # needs `ws`: (cd e2e/mock && npm i --no-package-lock)
PROFILES_DIR=<dir> VITE_API_URL=http://localhost:8000 \
  npx vite --port 5180 --strictPort
```

- **Profiles:** `<dir>/en.json` and `<dir>/fa.json` hold
  `{"theme":{"lang":"fa"}}` plus any colours or content
  to preview. Open `http://localhost:5180/?profile=fa`.
- **Sign-in:** the mock's OIDC issuer is fake. Seed the session the way
  `e2e/tests/auth.ts` (`seedAuthSession`) does. Put
  `localStorage["oidc.user:https://e2e.login.example.com/realms/e2e:e2eclient"]`
  in an init script before the app loads, with an `access_token`, a future
  `expires_at` and a `profile.sub`. A normal browser tab can't sign in.
- **A conversation:** the mock answers only scripted chat ids (`c-tool1`,
  `c-table`, `c-rtl`, `c-rtl-table`, `c-longreply`, …; the `*_CHAT_ID`
  constants in `e2e/mock/server.mjs`). The specs fulfil `GET /api/chats/<id>`
  themselves (`page.route`), so in a browser your init script must answer it
  too. Then send any message.
- **Drive it** with the chrome-devtools MCP (`chrome-devtools` skill):
  - Viewports: desktop 1440×900; iPhone 390×844 with an iOS user agent,
    `mobile,touch`; Android 412×915 with a Pixel user agent.
  - Each in `en` and `fa`, light and dark.
  - Screenshot before and after into the scratchpad and look at them.
- **Before calling it done:**
  - Run the touched vitest files with `--maxWorkers=3`.
  - Run `npx tsc -b --noEmit`.
  - Have `web-interface-guidelines` review the changed files.
  - Write down the user-facing steps a tester follows.
  - Add a Playwright spec for anything jsdom can't drive (per-test viewports
    for phones, not a new project).

## Deeper references

- Vendored here: `emil-mobile-native`, `emil-animate`,
  `emil-review-animations`, `web-interface-guidelines`,
  `anthropic-frontend-design` (marketing-page oriented; use it for tells and
  copy), `vercel-react-view-transitions`, `chrome-devtools-a11y-debugging`.
- Cited, not vendored (why: `../VENDORED.md`):
  - taste-skill `references/app-screens.md`
  - impeccable `harden.md` and `craft-floor.md`
  - ui-ux-pro-max
  - arabic-ready
  - vibefarsiui `persian-rtl-ui`
  - huashu-design
  - Ant Design X RICH (x.ant.design/docs/spec/introduce)
  - RTL Styling 101 (rtlstyling.com)
