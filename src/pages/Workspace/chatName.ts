import { t } from "@/i18n";

export function normalizeName(
  raw: string,
): { valid: true; value: string } | { valid: false; error?: string } {
  const stripped = raw.trim();
  if (!stripped) return { valid: false };
  const collapsed = stripped.replace(/\/{2,}/g, "/").replace(/^\/+|\/+$/g, "");
  if (!collapsed) return { valid: false, error: t("shellChatNameOnlySlashes") };
  if (collapsed.length > 200)
    return { valid: false, error: t("shellChatNameTooLong") };
  const segs = collapsed.split("/");
  if (segs.some((s) => s === "." || s === "..")) {
    return { valid: false, error: t("shellChatNameDotSegment") };
  }
  return { valid: true, value: collapsed };
}

// Chats have one level of folders. The text before the first "/" names the
// folder; everything after it is the title, later "/" included (a date such
// as 2026/07/29 is text, never a folder inside a folder).
export function splitChatName(name: string): {
  folder: string | null;
  title: string;
} {
  const at = name.indexOf("/");
  const folder = at > 0 ? name.slice(0, at).trim() : "";
  const title = at > 0 ? name.slice(at + 1).trim() : "";
  return folder && title ? { folder, title } : { folder: null, title: name };
}
