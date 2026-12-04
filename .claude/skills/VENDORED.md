# Vendored skills

Copies of third-party agent skills, pinned to the version below and checked
for commands and network fetches before they were added. Update one by
re-copying from the new pin and re-reading the diff; never point a skill at a
moving source (`@latest`, a fetched rules file).

| Skill directory | Source | Pin | License |
|---|---|---|---|
| `vercel-composition-patterns` | github.com/vercel-labs/agent-skills `skills/composition-patterns` | `1a2c79d` | MIT (SKILL.md front matter) |
| `vercel-react-best-practices` | same repo, `skills/react-best-practices` | `1a2c79d` | MIT (SKILL.md front matter) |
| `vercel-react-view-transitions` | same repo, `skills/react-view-transitions` | `1a2c79d` | MIT (SKILL.md front matter) |
| `chrome-devtools`, `chrome-devtools-a11y-debugging`, `chrome-devtools-memory-leak-debugging` | npm `chrome-devtools-mcp@1.12.0`, `skills/` | 1.12.0 | Apache-2.0 (`LICENSE` beside each) |
| `playwright-trace` | npm `playwright-core@1.64.1`, `lib/tools/skills/playwright-trace` | 1.64.1 | Apache-2.0 (`LICENSE` beside it) |
| `emil-mobile-native` | github.com/emilkowalski/skills `skills/mobile-native` | `a81dbca` | MIT (`LICENSE` beside it) |
| `emil-animate` | same repo, `skills/animate` (+ `RECIPES.md`) | `a81dbca` | MIT (`LICENSE` beside it) |
| `emil-review-animations` | same repo, `skills/review-animations` (+ `STANDARDS.md`) | `a81dbca` | MIT (`LICENSE` beside it) |
| `web-interface-guidelines` | github.com/vercel-labs/web-interface-guidelines `command.md` → `GUIDELINES.md`; `SKILL.md` is ours | `434b7f9` | MIT (`LICENSE` beside it) |
| `anthropic-frontend-design` | github.com/anthropics/skills `skills/frontend-design` | `ca45fc4` | Apache-2.0 (`LICENSE.txt` beside it) |

Left out on purpose:

- From `react-best-practices`: the `server-*` rules, `async-api-routes`,
  `client-swr-dedup`, `rendering-hydration-*` and `rendering-script-defer-async`
  (server rendering and Next.js only), and the compiled `AGENTS.md`.
- From `react-view-transitions`: `references/nextjs.md`; links to it inside
  the other reference files point at a file that is not here.
- assistant-ui's own skills (`assistant-ui/skills`): the repository carries no
  license file. An `assistant-ui-docs` MCP server answers the
  same questions from the published docs.
- Skills that pre-approve unpinned `npx …@latest`, download binaries, fetch
  their rules at run time or install hooks (e.g. `impeccable`, the `react-grab`
  skill), and the skill aggregator sites.
- From the Emil Kowalski skills: the "Initial Response" block, which tells
  the agent to answer a bare invocation with a canned greeting and nothing else.
  Each `name:` and every reference between the three vendored skills now uses
  the `emil-` name. References to the sibling skills we did not take
  (`improve-animations`, `find-animation-opportunities`, `animate-expo`,
  `pick-ui-library`) point at nothing here.
- From `web-interface-guidelines`: upstream's `command.md` front matter and
  `$ARGUMENTS` header, `install.sh`, `AGENTS.md`, and the `agent-skills`
  wrapper `web-design-guidelines`, which re-fetches `command.md` before every
  review. Our `SKILL.md` lists where the repo overrides the rules (sentence
  case, no hydration rules, per-text direction).
- `anthropic-frontend-design` is written for marketing pages and new visual
  identities. In chat-ui use it for its list of AI-template tells and its
  copywriting rules, not to restyle the app shell.
- `taste-skill` (Leonxlnx, MIT): `references/app-screens.md` is the app-screen
  half, but it drives its own `scripts/draw.mjs`, `lint.mjs` and `inspect.mjs`
  (Chrome over CDP), `library/*.json` and `assets/*`. Without them it is
  half-instructions, and with them it is a node toolchain to audit. Referenced
  from `chat-ui-design`, not vendored.
- `ui-ux-pro-max` (nextlevelbuilder, MIT): a CSV rule database behind a
  bundled CLI. Its touch-target and spacing rules are cited in `chat-ui-design`.
- `impeccable` (pbakaus, Apache-2.0): see the skills-that-run-commands line
  above. Its `harden.md` RTL rules (keep ZWNJ, treat ی/ي and ک/ك as equal
  in search, `Intl` with the UI locale) are cited in `chat-ui-design`.
- shadcn's skill: we don't use the shadcn CLI or its `migrate rtl`.
- Chinese: `huashu-design` (alchaincyf, MIT) is in Chinese and built for
  prototypes, decks and motion, not app screens. Ant Design X's RICH chat
  paradigm is a spec, not a skill. Both are cited, not vendored.
- Arabic: `arabic-ready` (jubyuhanna-create, MIT, 12 stars) ships a Python
  linter. Its typography rules (line-height 1.7–1.9, no letter-spacing,
  uppercase or italic, which icons to mirror) are cited instead.
- Persian: `vibefarsiui` `persian-rtl-ui` (TronIsHere, MIT) requires
  `<html dir="rtl">` with no per-component `dir`, which contradicts this app's
  rule (one shell geometry, direction per piece of text). Its
  digit, calendar and copy rules are cited in `chat-ui-design`.
