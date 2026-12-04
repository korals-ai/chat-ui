import { parse } from "yaml";

import { textField, type RoleFile } from "@/lib/roleFile";

// Reading a role or skill file's text. This module carries the YAML parser:
// import it dynamically (or from a chunk that is itself loaded on demand),
// never statically from code the first paint needs.

function parseFields(yaml: string): Record<string, unknown> | null {
  let fields: unknown;
  try {
    fields = parse(yaml);
  } catch {
    return null;
  }
  if (typeof fields !== "object" || fields === null || Array.isArray(fields))
    return null;
  return fields as Record<string, unknown>;
}

/** The server checks the file on save; this only reads it for labels, the
 * agent's identity and whether a chat can run as the role. */
export function readRoleFile(content: string): RoleFile {
  const end = content.startsWith("---\n") ? content.indexOf("\n---", 4) : -1;
  if (end < 0) return { fields: null, hasBody: content.trim() !== "" };
  // The body starts after the line that closes the frontmatter.
  const closing = content.indexOf("\n", end + 4);
  return {
    fields: parseFields(content.slice(4, end)),
    hasBody: closing >= 0 && content.slice(closing + 1).trim() !== "",
  };
}

/** The fields of a role or skill file's YAML frontmatter, or null when the
 * file has no frontmatter that parses to fields. */
export function roleFrontmatter(
  content: string,
): Record<string, unknown> | null {
  return readRoleFile(content).fields;
}

/** The `description` of a role file's YAML frontmatter, or null when the
 * file has no frontmatter that parses or no description. */
export function roleDescription(content: string): string | null {
  return textField(roleFrontmatter(content), "description");
}
