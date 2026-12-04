// A role or skill file as the app reads it. Parsing one needs the YAML
// parser, which lives in lib/roleFileParse.ts and is loaded on the first
// read, so this module (types and field access) stays in the entry chunk
// without it.

/** What the app reads of a role or skill file: the fields of its YAML
 * frontmatter (null when it has none that parses to fields) and whether any
 * text follows it (the role's instructions). */
export interface RoleFile {
  fields: Record<string, unknown> | null;
  hasBody: boolean;
}

/** A frontmatter field as trimmed text, or null when it is not non-blank
 * text. */
export function textField(
  fields: Record<string, unknown> | null,
  key: string,
): string | null {
  const value = fields?.[key];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}
