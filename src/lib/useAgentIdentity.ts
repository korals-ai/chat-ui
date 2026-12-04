import { useEffect, useMemo, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  agentFilePath,
  agentIdentity,
  type AgentIdentity,
} from "@/lib/agentIdentity";
import { api } from "@/lib/api";
import { folderListQuery } from "@/lib/backgroundPoll";
import type { RoleFile } from "@/lib/roleFile";
import { AGENTS_ROOT } from "@/lib/skills";
import type { FileNode } from "@/types";

// One cache of role and skill files as read (frontmatter fields, and whether
// a body follows) for every surface (the Files panel, the profile header,
// the starter cards, the in-chat role card, a chat with an agent), keyed by
// path and modification time so a saved file is read again. Every read is a
// background fetch: drawing an avatar never wakes a parked workspace.
function roleFileQuery(path: string, modifiedAt: number, enabled = true) {
  return {
    queryKey: ["role-file", path, modifiedAt] as const,
    // The parser (YAML) loads with the first read, beside the file itself.
    queryFn: async (): Promise<RoleFile> => {
      const [res, { readRoleFile }] = await Promise.all([
        api.fetchFileContentInBackground(path),
        import("@/lib/roleFileParse"),
      ]);
      return readRoleFile(await res.text());
    },
    enabled,
    staleTime: Infinity,
    retry: false,
  };
}

type ListedFile = Pick<FileNode, "path" | "modified_at">;

// The identity of the agent `name` from its role file; the fallbacks (no
// colour, no icon) until the file is read, or when there is none. One object
// per name and file content, so a context that carries it stays put.
export function useAgentIdentity(
  name: string,
  file: ListedFile | null,
  enabled = true,
): AgentIdentity {
  const { data } = useQuery({
    ...roleFileQuery(file?.path ?? "", file?.modified_at ?? 0),
    enabled: enabled && file !== null,
  });
  const fields = data?.fields ?? null;
  return useMemo(() => agentIdentity(name, fields), [name, fields]);
}

// Each file as read, in order (null until read).
export function useRoleFiles(
  files: readonly ListedFile[],
  enabled: boolean,
): (RoleFile | null)[] {
  return useQueries({
    queries: files.map((f) => roleFileQuery(f.path, f.modified_at, enabled)),
    combine: (results) => results.map((r) => r.data ?? null),
  });
}

// The agent roles folder's listing is read again at most this often for the
// role cards (the Files panel polls it while the folder is open).
const ROLES_LISTING_STALE_MS = 60_000;

// The identity of a role a chat hands work to, by its name, from the agent
// roles folder's one-folder listing (shared with the Files panel); a
// built-in role (Explore, general-purpose) has no file and keeps the
// fallbacks.
export function useAgentIdentityByName(name: string): AgentIdentity {
  const queryClient = useQueryClient();
  const { data: roles } = useQuery({
    ...folderListQuery(queryClient, AGENTS_ROOT),
    staleTime: ROLES_LISTING_STALE_MS,
    enabled: name !== "",
  });
  const path = agentFilePath(name);
  const file = roles?.entries.find((f) => f.path === path && !f.is_dir) ?? null;
  return useAgentIdentity(name, file);
}

// The same for a chat that may run as an agent: null when it names none.
export function useChatAgentIdentity(
  name: string | null,
): AgentIdentity | null {
  const identity = useAgentIdentityByName(name ?? "");
  return name === null ? null : identity;
}

// An object URL for the avatar image at `path` in the team's files, or null
// until it loads (or when it cannot).
export function useAgentAvatarUrl(path: string | null): string | null {
  const { data: blob } = useQuery({
    queryKey: ["agent-avatar", path] as const,
    queryFn: async () => {
      const res = await api.fetchFileContentInBackground(path!);
      return res.blob();
    },
    enabled: path !== null,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) return;
    const created = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one URL per blob, revoked on change
    setUrl(created);
    return () => {
      URL.revokeObjectURL(created);
      setUrl(null);
    };
  }, [blob]);
  return path === null ? null : url;
}
