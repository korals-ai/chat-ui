---
name: web-interface-guidelines
description: Review this web app's files against Vercel's Web Interface Guidelines (accessibility, focus, forms, animation, typography, touch, safe areas, theming, i18n) and report findings as file:line. Use when asked to review UI code, audit a component for interface quality, or check a chat-ui change before merging.
license: MIT
---

# Web Interface Guidelines review

The rules are in [GUIDELINES.md](GUIDELINES.md), a pinned copy of
`command.md` from github.com/vercel-labs/web-interface-guidelines (see
`../VENDORED.md`). Read the rules from that file. Never fetch them from the network.

## How to review

1. Take the files named by the user, or the chat-ui files changed on the branch:
   `git diff --name-only origin/main...HEAD -- src` (from the app's folder).
2. Read each file and check it against every section of GUIDELINES.md.
3. Report in the guidelines' output format: grouped by file, one terse
   `path:line - finding` per issue, `✓ pass` for a clean file, no preamble.

## Where this repo overrides the guidelines

- **Copy is sentence case**, not Title Case. Strings live in the i18n
  dictionaries (`src/i18n/`). A finding on copy names the key,
  not a literal in the component.
- **Hydration rules do not apply.** chat-ui is a client-only Vite SPA, so skip
  the "Hydration Safety" section and Next.js-only advice (`priority`).
- **Direction is per piece of text.** One shell geometry for every language,
  and `dir="auto"` / `<bdi>` on each piece of user or model text. Skip
  "Detect language via Accept-Language": the install sets the UI language.
  The house rules are in `../chat-ui-design/SKILL.md`.
- **Tokens, not literals.** A colour, radius, shadow or duration written as a
  literal where a `src/index.css` token exists is a finding.
