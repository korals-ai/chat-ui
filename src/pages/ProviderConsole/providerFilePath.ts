import { t } from "@/i18n";
import { AGENTS_ROOT, SKILLS_ROOT, isValidSkillName } from "@/lib/skills";

// The rule identity enforces on a provider file path; checked
// here only to answer before the round trip.
const INSTRUCTION_FILE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}\.md$/;
const MAX_SEGMENT = 128;
// An agent role (a Claude Code subagent file): `${AGENTS_ROOT}/<name>.md`,
// the name under the skill-name rule.

function isSafeSegment(segment: string): boolean {
  return (
    segment !== "" &&
    segment !== "." &&
    segment !== ".." &&
    segment.length <= MAX_SEGMENT &&
    !/[\\\0\r\n]/.test(segment)
  );
}

export function providerFilePathProblem(path: string): string | null {
  if (path === "CLAUDE.md") return t("consoleFilePathClaudeReserved");
  if (INSTRUCTION_FILE_RE.test(path)) return null;
  if (path.startsWith(SKILLS_ROOT + "/")) {
    const [name = "", ...rest] = path.slice(SKILLS_ROOT.length + 1).split("/");
    if (!isValidSkillName(name)) return t("consoleFilePathSkillName");
    if (rest.length === 0 || !rest.every(isSafeSegment))
      return t("consoleFilePathSkillFolder", {
        example: `${SKILLS_ROOT}/${name}/SKILL.md`,
      });
    return null;
  }
  if (path.startsWith(AGENTS_ROOT + "/")) {
    const rest = path.slice(AGENTS_ROOT.length + 1);
    if (!rest.endsWith(".md") || rest.includes("/"))
      return t("consoleFilePathShape", {
        root: SKILLS_ROOT,
        agents: AGENTS_ROOT,
      });
    if (!isValidSkillName(rest.slice(0, -".md".length)))
      return t("consoleFilePathRoleName");
    return null;
  }
  return t("consoleFilePathShape", { root: SKILLS_ROOT, agents: AGENTS_ROOT });
}
