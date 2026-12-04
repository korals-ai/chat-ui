import { detectDir } from "@/lib/detectDir";

function textOfPart(part: unknown): string {
  if (typeof part !== "object" || part === null) return "";
  const p = part as { type?: unknown; text?: unknown };
  if (
    (p.type === "text" || p.type === "reasoning") &&
    typeof p.text === "string"
  )
    return p.text;
  return "";
}

export function messageDirFromParts(parts: readonly unknown[]): "rtl" | "ltr" {
  return detectDir(parts.map(textOfPart).join(" "));
}
