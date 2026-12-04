import type { MessageKey } from "@/i18n/en";
import type { ProductContent } from "@/lib/runtimeConfig";

/** The brand keys the empty chat shows, each editable in place. */
export interface BrandField {
  key: keyof ProductContent;
  label: MessageKey;
  /** One entry per line (quick starts). */
  lines: boolean;
}

export const BRAND_FIELDS: BrandField[] = [
  { key: "emptyChatHeading", label: "consoleEditHeading", lines: false },
  { key: "emptyChatSubtext", label: "consoleEditSubtext", lines: false },
  { key: "emptyChatQuickStarts", label: "consoleEditQuickStarts", lines: true },
];

/** The provider's persona file: what its agent is told first. */
export const PERSONA_PATH = "AGENTS.md";

// This browser's choice to see the page as a member does; kept per viewer.
const VIEW_AS_MEMBER_KEY = "providerAdmin.viewAsMember";

export function readViewAsMember(): boolean {
  try {
    return localStorage.getItem(VIEW_AS_MEMBER_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeViewAsMember(on: boolean): void {
  try {
    if (on) localStorage.setItem(VIEW_AS_MEMBER_KEY, "1");
    else localStorage.removeItem(VIEW_AS_MEMBER_KEY);
  } catch {
    /* storage disabled: the choice lasts this page only */
  }
}
