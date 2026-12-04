import { useQueries, useQueryClient } from "@tanstack/react-query";

import { folderListQuery, listPollInterval } from "@/lib/backgroundPoll";
import { folderOf } from "@/lib/workspaceFolders";
import type { FileNode, FolderListing } from "@/types";

interface FolderResult {
  data: FolderListing | undefined;
  isError: boolean;
}

// Undefined until every folder has answered; a folder that is gone (an
// error) holds nothing.
function entriesOnceAnswered(
  results: readonly FolderResult[],
): FileNode[] | undefined {
  if (results.some((r) => r.data === undefined && !r.isError)) return undefined;
  return results.flatMap((r) => r.data?.entries ?? []);
}

// The entries of the folders that hold the open tabs, polled while shown, so
// a tab knows its file's size, owner and whether the member may edit it. No
// other folder is listed for it.
export function useOpenFileIndex(
  openFilePaths: readonly string[],
  enabled: boolean,
): FileNode[] | undefined {
  const queryClient = useQueryClient();
  const folders = [...new Set(openFilePaths.map(folderOf))];
  return useQueries({
    queries: folders.map((folder) => ({
      ...folderListQuery(queryClient, folder),
      refetchInterval: listPollInterval,
      enabled,
    })),
    combine: entriesOnceAnswered,
  });
}
