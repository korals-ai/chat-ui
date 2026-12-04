import { runtimeConfig } from "@/lib/runtimeConfig";

import { en, type MessageKey } from "./en";
import { fa } from "./fa";
import {
  EN_GLOSSARY,
  FA_GLOSSARY,
  isGlossaryKey,
  type Glossary,
} from "./glossary";

export type { MessageKey } from "./en";
export { withNodes } from "./withNodes";

// UI strings. The install profile picks the language (`theme.lang`,
// lib/brandTheme.ts); a language it does not ship shows English.
const CATALOGS: Record<string, Record<MessageKey, string>> = { fa };
const GLOSSARIES: Record<string, Glossary> = {
  en: EN_GLOSSARY,
  fa: FA_GLOSSARY,
};

type MessageVars = Record<string, string | number>;

export function locale(): string {
  return (runtimeConfig()?.theme?.lang ?? "en").split("-")[0]!.toLowerCase();
}

// Dates, numbers and lists follow the install's language: a language with
// its own digits and calendar gets them through Intl, others the browser
// default.
export function intlLocale(): string | undefined {
  return locale() === "fa" ? "fa" : undefined;
}

// The side panels (sidebar, rail, phone drawer) sit on the side the install's
// language starts from; the chat column keeps per-text direction.
export function uiDir(): "rtl" | "ltr" {
  return locale() === "fa" ? "rtl" : "ltr";
}

// The language's word for a glossary token's noun (`{@team}`), capitalised
// when the token is (`{@Team}`); the install's /config.json `glossary`
// renames a noun. An unknown token stays as written.
function glossaryWord(lang: string, token: string): string | null {
  const key = token.charAt(0).toLowerCase() + token.slice(1);
  if (!isGlossaryKey(key)) return null;
  const word =
    runtimeConfig()?.glossary?.[key] ?? (GLOSSARIES[lang] ?? EN_GLOSSARY)[key];
  return token === key ? word : word.charAt(0).toUpperCase() + word.slice(1);
}

export function t(key: MessageKey, vars?: MessageVars): string {
  const lang = locale();
  const raw = CATALOGS[lang]?.[key] ?? en[key];
  const text = raw.includes("{@")
    ? raw.replace(
        /\{@(\w+)\}/g,
        (match, token: string) => glossaryWord(lang, token) ?? match,
      )
    : raw;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}
