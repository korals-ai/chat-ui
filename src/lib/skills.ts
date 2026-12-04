import { t } from "@/i18n";
import type { FileNode } from "@/types";

// The Files API serves the team's skills and agent roles folders at these
// paths (the workspace's `.claude/skills` and `.claude/agents`); the
// `.claude` folder itself stays hidden, so the panel shows each as a
// top-level folder. A skill or role every chat already has sits beside the
// team's own, each entry marked `read_only`; every write there is a 403.
export const SKILLS_ROOT = ".claude/skills";
export const AGENTS_ROOT = ".claude/agents";
export const SKILL_FILE = "SKILL.md";

const TEAM_ROOT_LABELS: Record<string, string> = {
  [SKILLS_ROOT]: "skills",
  [AGENTS_ROOT]: "agents",
};
export const TEAM_ROOTS = Object.keys(TEAM_ROOT_LABELS);

// The skill-name rule, the same one the server enforces.
const SKILL_NAME_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function isValidSkillName(name: string): boolean {
  return SKILL_NAME_RE.test(name);
}

export function isSkillsRoot(path: string): boolean {
  return path === SKILLS_ROOT;
}

export function isAgentsRoot(path: string): boolean {
  return path === AGENTS_ROOT;
}

// The skills or agents folder: shown at the top level, pinned, and never
// renamed, moved or deleted.
export function isTeamRoot(path: string): boolean {
  return path in TEAM_ROOT_LABELS;
}

function isUnderSkillsRoot(path: string): boolean {
  return path.startsWith(SKILLS_ROOT + "/");
}

// Path segments with each team root as ONE segment, so the tree shows it as
// a top-level folder and never materializes a `.claude` folder above it.
export function treeSegments(path: string): string[] {
  for (const root of TEAM_ROOTS) {
    if (path === root) return [root];
    if (path.startsWith(root + "/")) {
      const rest = path.slice(root.length + 1).split("/");
      return [root, ...rest.filter(Boolean)];
    }
  }
  return path.split("/").filter(Boolean);
}

function skillsSegments(path: string): string[] {
  if (!isUnderSkillsRoot(path)) return [];
  return path.slice(SKILLS_ROOT.length + 1).split("/");
}

// The skill a path belongs to: `<name>` of `.claude/skills/<name>/...`.
export function skillNameOf(path: string): string | null {
  return skillsSegments(path)[0] || null;
}

export function skillsDisplayName(path: string, name: string): string {
  return TEAM_ROOT_LABELS[path] ?? name;
}

// The skills and agents roots and every read-only entry (a skill or role
// every chat already has, and everything in it): a member cannot rename,
// move or delete them, nor drop anything into them.
export function isFixedEntry(
  path: string,
  file: Pick<FileNode, "read_only"> | undefined,
): boolean {
  return isTeamRoot(path) || file?.read_only === true;
}

function skillNames(files: readonly FileNode[], managed: boolean): Set<string> {
  const names = new Set<string>();
  for (const file of files) {
    if ((file.read_only === true) !== managed) continue;
    const name = skillNameOf(file.path);
    if (name) names.add(name);
  }
  return names;
}

export function managedSkillNames(files: readonly FileNode[]): Set<string> {
  return skillNames(files, true);
}

export function skillNameProblem(
  name: string,
  files: readonly FileNode[],
): string | null {
  if (!isValidSkillName(name)) return t("filesSkillNameInvalid");
  if (managedSkillNames(files).has(name))
    return t("filesSkillNameManaged", { name });
  if (skillNames(files, false).has(name))
    return t("filesSkillNameTaken", { name });
  return null;
}

export function skillFilePath(name: string): string {
  return `${SKILLS_ROOT}/${name}/${SKILL_FILE}`;
}

// JSON string quoting is valid YAML, so any description survives the
// frontmatter parse.
export function skillTemplate(name: string, description: string): string {
  return [
    "---",
    `name: ${name}`,
    `description: ${JSON.stringify(description.trim())}`,
    "---",
    "",
    `# ${name}`,
    "",
    "Write the steps the agent should follow when this skill applies.",
    "",
  ].join("\n");
}
