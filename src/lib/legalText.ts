import type { ProductBranding } from "@/lib/runtimeConfig";

// A provider's legal text names it through placeholders ({legalEntity},
// {domain}, …) the brand's product values fill, so one text serves however
// the provider names itself.

const PLACEHOLDERS: readonly (keyof ProductBranding)[] = [
  "name",
  "domain",
  "legalEntity",
  "legalEmail",
  "privacyEmail",
  "supportEmail",
  "operatorAddress",
  "serviceDescription",
];

/** The text with each known {placeholder} replaced by the product value. */
export function fillLegalPlaceholders(
  text: string,
  p: ProductBranding,
): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    (PLACEHOLDERS as readonly string[]).includes(key)
      ? String(p[key as keyof ProductBranding])
      : match,
  );
}
