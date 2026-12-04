import { useMemo } from "react";
import {
  useQueries,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";

import { folderListQuery, listPollInterval } from "@/lib/backgroundPoll";
import { SKILLS_ROOT } from "@/lib/skills";
import { foldersAbove } from "@/lib/workspaceFolders";
import type { FileNode, FolderListing } from "@/types";

import type { FolderListings } from "./explorerTree";

// The files root's query (always first) and every listing fetched, by
// folder ("" for the root, which the wire calls ".").
function listingsOf(results: UseQueryResult<FolderListing>[]): {
  root: UseQueryResult<FolderListing>;
  listings: FolderListings;
} {
  const listings = new Map<string, FolderListing>();
  for (const r of results) {
    if (r.data) listings.set(r.data.path === "." ? "" : r.data.path, r.data);
  }
  return { root: results[0]!, listings };
}

// The Files panel lists one folder per query. The files root is always
// listed; the folders the member opened, the icon view's folder and the
// folders above it (and the skills root while the new-skill dialog is open)
// are polled; the folders above the open file are listed once so the tree
// can show it.
export function useExplorerListings({
  openFolders,
  iconGrid,
  iconFolder,
  newSkillOpen,
  activePath,
  enabled,
}: {
  openFolders: ReadonlySet<string>;
  iconGrid: boolean;
  iconFolder: string;
  newSkillOpen: boolean;
  activePath: string | null;
  enabled: boolean;
}): {
  root: UseQueryResult<FolderListing>;
  listings: FolderListings;
  files: FileNode[];
} {
  const queryClient = useQueryClient();
  const polledFolders = useMemo(() => {
    // A folder left open inside one since closed is not shown: not polled.
    const shown = [...openFolders].filter((f) =>
      foldersAbove(f).every((above) => above === "" || openFolders.has(above)),
    );
    const out = new Set<string>(["", ...shown]);
    if (iconGrid && iconFolder)
      for (const f of [...foldersAbove(iconFolder), iconFolder]) out.add(f);
    if (newSkillOpen) out.add(SKILLS_ROOT);
    return out;
  }, [openFolders, iconGrid, iconFolder, newSkillOpen]);
  const shownFolders = useMemo(() => {
    const out = new Set(polledFolders);
    if (activePath) for (const f of foldersAbove(activePath)) out.add(f);
    return [...out];
  }, [polledFolders, activePath]);
  const { root, listings } = useQueries({
    queries: shownFolders.map((folder) => ({
      ...folderListQuery(queryClient, folder),
      refetchInterval: polledFolders.has(folder) ? listPollInterval : false,
      enabled,
    })),
    combine: listingsOf,
  });
  const files = useMemo(
    () => [...listings.values()].flatMap((l) => l.entries),
    [listings],
  );
  return { root, listings, files };
}
