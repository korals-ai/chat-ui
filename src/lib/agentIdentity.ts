import type { CSSProperties } from "react";

import { isImagePath } from "@/lib/fileOps";
import { textField } from "@/lib/roleFile";
import { AGENTS_ROOT } from "@/lib/skills";

// An agent role's visual identity, read from its file's frontmatter (the
// file stays the source of truth).
// Claude Code ignores the keys it does not know, so `icon`, `avatar`,
// `greeting` and `starters` ride along; `color` is its own field.

// Claude Code's subagent colours, in its own order. index.css maps each to a
// light and a dark token (`--color-agent-<colour>`).
export const AGENT_COLORS = [
  "red",
  "blue",
  "green",
  "yellow",
  "purple",
  "orange",
  "pink",
  "cyan",
] as const;
type AgentColor = (typeof AGENT_COLORS)[number];

const MAX_AGENT_STARTERS = 4;

type AgentIcon =
  | { kind: "emoji"; value: string }
  | { kind: "lucide"; name: string };

export interface AgentIdentity {
  name: string;
  description: string | null;
  color: AgentColor;
  icon: AgentIcon | null;
  /** A path in the team's files, fetched through the Files API. */
  avatar: string | null;
  greeting: string | null;
  starters: string[];
  model: string | null;
  tools: string[];
}

// The CSS custom property an agent's surfaces read its colour from
// (index.css `--color-agent-<colour>`).
export function agentColorStyle(color: AgentColor): CSSProperties {
  return { "--agent": `var(--color-agent-${color})` } as CSSProperties;
}

function isAgentColor(value: unknown): value is AgentColor {
  return (AGENT_COLORS as readonly unknown[]).includes(value);
}

// A stable colour for an agent that names none: FNV-1a over the name.
export function hashedAgentColor(name: string): AgentColor {
  let hash = 0x811c9dc5;
  for (const ch of name) {
    hash ^= ch.codePointAt(0)!;
    hash = Math.imul(hash, 0x01000193);
  }
  return AGENT_COLORS[(hash >>> 0) % AGENT_COLORS.length]!;
}

// Up to two letters from the name's words ("support-agent" → "SA").
export function agentInitials(name: string): string {
  const words = name.split(/[\s_-]+/).filter(Boolean);
  const letters = words.length > 1 ? words.slice(0, 2) : [words[0] ?? "?"];
  return letters
    .map((w) => Array.from(w)[0] ?? "")
    .join("")
    .toLocaleUpperCase();
}

const LUCIDE_NAME_RE = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;

// `icon`: an emoji, or a lucide icon name in kebab case ("briefcase") or
// Pascal case ("BriefcaseBusiness"). Anything else is no icon.
export function parseAgentIcon(value: unknown): AgentIcon | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (v === "") return null;
  if (EMOJI_RE.test(v) && Array.from(v).length <= 8)
    return { kind: "emoji", value: v };
  const kebab = v
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
  return LUCIDE_NAME_RE.test(kebab) ? { kind: "lucide", name: kebab } : null;
}

// `avatar`: an image in the team's files ("brand/reviewer.png"). Never a URL
// and never outside the files root, so the browser only ever loads it
// through the Files API.
export function parseAgentAvatar(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const path = value.trim().replace(/^(\.\/)+/, "");
  if (path === "" || path.startsWith("/") || path.includes("\\")) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return null;
  if (path.split("/").some((s) => s === ".." || s === "." || s === ""))
    return null;
  return isImagePath(path) ? path : null;
}

function parseStarters(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((s): s is string => typeof s === "string" && s.trim() !== "")
    .map((s) => s.trim())
    .slice(0, MAX_AGENT_STARTERS);
}

// Claude Code's `tools`: a comma-separated string or a list.
function parseTools(value: unknown): string[] {
  const items =
    typeof value === "string"
      ? value.split(",")
      : Array.isArray(value)
        ? value.filter((s): s is string => typeof s === "string")
        : [];
  return items.map((s) => s.trim()).filter(Boolean);
}

// The identity of the agent `name` from its frontmatter fields (null: no
// file, or one that does not parse). A value it cannot use falls back:
// avatar → icon → initials; no colour → one hashed from the name.
export function agentIdentity(
  name: string,
  fields: Record<string, unknown> | null,
): AgentIdentity {
  const color = fields?.color;
  return {
    name,
    description: textField(fields, "description"),
    color: isAgentColor(color) ? color : hashedAgentColor(name),
    icon: parseAgentIcon(fields?.icon),
    avatar: parseAgentAvatar(fields?.avatar),
    greeting: textField(fields, "greeting"),
    starters: parseStarters(fields?.starters),
    model: textField(fields, "model"),
    tools: parseTools(fields?.tools),
  };
}

const AGENT_FILE_RE = new RegExp(
  `^${AGENTS_ROOT.replace(".", "\\.")}/([^/]+)\\.md$`,
);

// The agent a path is the role file of: `<name>` of `.claude/agents/<name>.md`.
export function agentNameOf(path: string): string | null {
  return AGENT_FILE_RE.exec(path)?.[1] ?? null;
}

export function agentFilePath(name: string): string {
  return `${AGENTS_ROOT}/${name}.md`;
}
