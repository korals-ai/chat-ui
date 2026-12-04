// The concept nouns the UI names: the team a member works in (a tenant), its
// workspace, and the provider that offers it. Catalog strings write the noun
// as a token, `{@team}`, `{@teams}` or `{@Team}` (capitalised); t() swaps in
// the language's word. Renaming a noun is a change to this table, or to an
// install's /config.json `glossary`, not to every string. A language's
// suffixes stay outside the token (`{@team}<suffix>`), so a new word takes
// them too.
export const EN_GLOSSARY = {
  team: "team",
  teams: "teams",
  teammate: "teammate",
  teammates: "teammates",
  workspace: "workspace",
  workspaces: "workspaces",
  provider: "provider",
  providers: "providers",
} as const;

type GlossaryKey = keyof typeof EN_GLOSSARY;
export type Glossary = Record<GlossaryKey, string>;

export const FA_GLOSSARY: Glossary = {
  team: "تیم",
  teams: "تیم‌ها",
  teammate: "هم‌تیمی",
  teammates: "هم‌تیمی‌ها",
  workspace: "فضای کار",
  workspaces: "فضاهای کار",
  provider: "ارائه‌دهنده",
  providers: "ارائه‌دهنده‌ها",
};

export function isGlossaryKey(name: string): name is GlossaryKey {
  return Object.hasOwn(EN_GLOSSARY, name);
}
