import { useMemo } from "react";
import type { SuggestionConfig } from "@assistant-ui/react";
import { useQueries, useQueryClient } from "@tanstack/react-query";

import { agentIdentity, type AgentIdentity } from "@/lib/agentIdentity";
import { folderListQuery } from "@/lib/backgroundPoll";
import { textField } from "@/lib/roleFile";
import { content } from "@/lib/runtimeConfig";
import { AGENTS_ROOT, SKILLS_ROOT } from "@/lib/skills";
import type { FileNode, FolderListing } from "@/types";
import {
  MAX_AGENT_CARDS,
  MAX_STARTERS,
  agentStarterSuggestions,
  isStartableRole,
  skillStarterPrompt,
  teamStarters,
} from "@/lib/teamStarters";
import { useRoleFiles } from "@/lib/useAgentIdentity";

// A starter skill's folder is read again at most this often.
const SKILL_FOLDER_STALE_MS = 60_000;

function skillFolderOf(skillFile: string): string {
  return skillFile.slice(0, skillFile.lastIndexOf("/"));
}

// Both folders' entries once both answered; undefined until then.
function entriesOfBoth(
  results: readonly { data: FolderListing | undefined }[],
): FileNode[] | undefined {
  if (results.some((r) => r.data === undefined)) return undefined;
  return results.flatMap((r) => r.data?.entries ?? []);
}

// What the new-chat screen offers under its composer.
// - No agent picked: `suggestions` are the install's quick starts, then the
//   team's pinned skills, each with its frontmatter description once the
//   file is read (the name alone until then), at most MAX_STARTERS;
//   `agents` are the first MAX_AGENT_CARDS roles a chat can run as
//   (isStartableRole), which a card picks rather than suggests.
// - `pickedName` names the agent the chat being started runs as: `picked` is
//   its identity, `suggestions` are its own `starters` and no other card
//   shows. `pickedGone` says the listing no longer holds a role a chat can
//   run as under that name (a pick restored from a draft after the role was
//   deleted or emptied): the caller drops the pick.
// Reading stays in the background so the cards never wake a parked
// workspace. Every agent role file is read, uncapped: which four get a card
// and whether a pick still stands are both decided from the files as read,
// so a bound on the reads would decide them by which files it skipped. Each
// is one cached read per file version. isSkill tells a skill's card from a
// quick start by its prompt.
export function useStarterSuggestions(
  enabled: boolean,
  pickedName: string | null,
): {
  suggestions: SuggestionConfig[];
  isSkill: (prompt: string) => boolean;
  agents: AgentIdentity[];
  picked: AgentIdentity | null;
  pickedGone: boolean;
} {
  const queryClient = useQueryClient();
  // The two folders' one-folder listings: a skill is a folder of the skills
  // folder, a role a file of the agents folder.
  const listing = useQueries({
    queries: [SKILLS_ROOT, AGENTS_ROOT].map((folder) => ({
      ...folderListQuery(queryClient, folder),
      enabled,
    })),
    combine: entriesOfBoth,
  });
  const starters = useMemo(() => teamStarters(listing ?? []), [listing]);
  // A skill folder's time does not move when its SKILL.md is edited, so
  // each starter skill's folder (at most MAX_STARTERS) is listed for that
  // file's own time; until it answers, the folder's time stands in.
  const skillFileTimes = useQueries({
    queries: starters
      .filter((s) => s.kind === "skill")
      .map((s) => ({
        ...folderListQuery(queryClient, skillFolderOf(s.path)),
        staleTime: SKILL_FOLDER_STALE_MS,
        enabled,
      })),
    combine: (results) =>
      new Map(
        results.flatMap((r) =>
          (r.data?.entries ?? []).map((e) => [e.path, e.modified_at] as const),
        ),
      ),
  });
  const roleFiles = useRoleFiles(
    starters.map((s) => ({
      path: s.path,
      modified_at: skillFileTimes.get(s.path) ?? s.modifiedAt,
    })),
    enabled,
  );

  const skills = starters.flatMap((s, i) =>
    s.kind === "skill"
      ? [
          {
            title: s.name,
            label: textField(roleFiles[i]?.fields ?? null, "description") ?? "",
            prompt: skillStarterPrompt(s.name),
          },
        ]
      : [],
  );
  const cards = [...content().emptyChatQuickStarts, ...skills].slice(
    0,
    MAX_STARTERS,
  );
  const startable = starters
    .flatMap((s, i) => {
      const file = roleFiles[i] ?? null;
      return s.kind === "agent" && isStartableRole(s.name, file)
        ? [agentIdentity(s.name, file.fields)]
        : [];
    })
    .slice(0, MAX_AGENT_CARDS);

  // The pick stands until the listing shows no such role, or its file is
  // read and a chat cannot run as it; until then it keeps the fallbacks.
  const pickedAt = starters.findIndex(
    (s) => s.kind === "agent" && s.name === pickedName,
  );
  const pickedFile = roleFiles[pickedAt] ?? null;
  const pickedGone =
    pickedName !== null &&
    listing !== undefined &&
    (pickedAt < 0 ||
      (pickedFile !== null && !isStartableRole(pickedName, pickedFile)));
  const pickedKey = JSON.stringify(
    pickedName === null || pickedGone
      ? null
      : agentIdentity(pickedName, pickedFile?.fields ?? null),
  );
  const picked = useMemo(
    () => JSON.parse(pickedKey) as AgentIdentity | null,
    [pickedKey],
  );

  // One identity per content, so the runtime config is rebuilt only when a
  // card changes.
  const key = JSON.stringify(
    picked ? agentStarterSuggestions(picked.starters) : cards,
  );
  const agentsKey = JSON.stringify(picked ? [] : startable);
  const skillPrompts = JSON.stringify(
    picked ? [] : skills.map((s) => s.prompt),
  );
  const suggestions = useMemo(
    () => JSON.parse(key) as SuggestionConfig[],
    [key],
  );
  const agents = useMemo(
    () => JSON.parse(agentsKey) as AgentIdentity[],
    [agentsKey],
  );
  const isSkill = useMemo(() => {
    const prompts = new Set(JSON.parse(skillPrompts) as string[]);
    return (prompt: string) => prompts.has(prompt);
  }, [skillPrompts]);
  return { suggestions, isSkill, agents, picked, pickedGone };
}
