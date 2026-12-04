import type { SuggestionConfig } from "@assistant-ui/react";

import { t } from "@/i18n";
import { agentNameOf } from "@/lib/agentIdentity";
import { textField, type RoleFile } from "@/lib/roleFile";
import { SKILL_FILE, SKILLS_ROOT } from "@/lib/skills";
import type { FileNode } from "@/types";

// The new-chat screen offers at most this many starter cards: a calm two
// columns of three, as in vercel/chatbot's suggested actions.
export const MAX_STARTERS = 6;

// After them it offers at most this many agents to chat with. The agents
// have their own allowance: their card is the only way to start a chat with
// one, so a team's skills must never crowd them out.
export const MAX_AGENT_CARDS = 4;

type StarterKind = "skill" | "agent";

// One starter card: a skill or agent role from the team's pinned `skills/`
// and `agents/` folders, and the file whose frontmatter describes it.
interface TeamStarter {
  kind: StarterKind;
  name: string;
  path: string;
  modifiedAt: number;
}

const SKILL_FOLDER_RE = new RegExp(
  `^${SKILLS_ROOT.replace(".", "\\.")}/([^/]+)$`,
);

// A skill is a folder of the skills folder, described by the SKILL.md in it
// (its path derived; useStarterSuggestions lists the folder for the file's
// own time, the folder's standing in until then); a role is a file of the
// agents folder.
function starterOf(entry: FileNode): TeamStarter | null {
  const skill = entry.is_dir
    ? SKILL_FOLDER_RE.exec(entry.path)?.[1]
    : undefined;
  if (skill !== undefined)
    return {
      kind: "skill",
      name: skill,
      path: `${entry.path}/${SKILL_FILE}`,
      modifiedAt: entry.modified_at,
    };
  const agent = entry.is_dir ? null : agentNameOf(entry.path);
  if (agent === null) return null;
  return {
    kind: "agent",
    name: agent,
    path: entry.path,
    modifiedAt: entry.modified_at,
  };
}

// The skills first (at most MAX_STARTERS), then every agent role, each by
// name, from the skills and agents folders' entries. Which agents get a card
// is decided once their files are read (isStartableRole), so none is cut
// here.
export function teamStarters(files: readonly FileNode[]): TeamStarter[] {
  const byName = (a: TeamStarter, b: TeamStarter) =>
    a.name.localeCompare(b.name);
  const all = files.map(starterOf).filter((s): s is TeamStarter => s !== null);
  return [
    ...all
      .filter((s) => s.kind === "skill")
      .sort(byName)
      .slice(0, MAX_STARTERS),
    ...all.filter((s) => s.kind === "agent").sort(byName),
  ];
}

// What a skill's card puts in the composer: the start of a request the
// member finishes, never a message sent for them. (An agent's card puts
// nothing there: it picks the agent the new chat runs as.)
export function skillStarterPrompt(name: string) {
  return t("starterSkillPrompt", { name });
}

const ROLE_NAME_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const DEFAULT_AGENT_NAME = "default-assistant";

// Whether a chat can run as the role `name` (its file's stem), once its file
// is read: only then is its card offered. It mirrors what the pod accepts,
// so a card never leads to a refused create or a chat that cannot start:
// - the name rule of a chat's agent (`POST /chats` answers 422 otherwise), and never the
//   default agent's reserved name (`DefaultAgentName`);
// - a role the CLI loads under its file's name and runs on its own prompt:
//   frontmatter that parses, a `name` equal to the
//   stem when one is given, a description, and a body.
export function isStartableRole(
  name: string,
  file: RoleFile | null,
): file is RoleFile {
  if (!ROLE_NAME_RE.test(name) || name === DEFAULT_AGENT_NAME) return false;
  if (file === null || file.fields === null || !file.hasBody) return false;
  if ("name" in file.fields && file.fields.name !== name) return false;
  return textField(file.fields, "description") !== null;
}

// An agent's own `starters` as suggestions: each puts its whole text in the
// composer, never sent for the member.
export function agentStarterSuggestions(
  starters: readonly string[],
): SuggestionConfig[] {
  return starters.map((starter) => ({
    title: starter,
    label: "",
    prompt: starter,
  }));
}
