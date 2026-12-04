import type { QueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { folderKey } from "@/lib/backgroundPoll";
import { MENTION_INDEX_KEY } from "@/lib/fileMentionContext";
import { treeSegments } from "@/lib/skills";
import type { FileNode, FileSearchResult, FolderListing } from "@/types";

// The Files panel lists one folder per request ("" is the files root) and a
// folder's entries only once the member opens it. These helpers read and
// refresh those per-folder listings for every surface that needs a file's
// entry: the explorer, the tabs, uploads, the skills and agents folders.

/** Every folder whose listing shows a step towards `path`, from the files
 * root down to the folder `path` is in. The team's skills and agents
 * folders are listed at the top (their hidden parent never is). */
export function foldersAbove(path: string): string[] {
  const out = [""];
  const parts = treeSegments(path).slice(0, -1);
  for (let i = 1; i <= parts.length; i++) out.push(parts.slice(0, i).join("/"));
  return out;
}

/** The folder whose listing shows `path`: "" at the top. */
export function folderOf(path: string): string {
  return foldersAbove(path).at(-1) ?? "";
}

/** A listing already fetched, or undefined. */
export function cachedFolder(
  queryClient: QueryClient,
  folder: string,
): FolderListing | undefined {
  return queryClient.getQueryData<FolderListing>(folderKey(folder));
}

/** Every entry of every folder listed so far. */
export function loadedEntries(queryClient: QueryClient): FileNode[] {
  return queryClient
    .getQueriesData<FolderListing>({ queryKey: ["files"] })
    .flatMap(([, listing]) => listing?.entries ?? []);
}

/** The folders the chat's file-link search found (one bounded walk across
 * the workspace, `MENTION_INDEX_KEY`), as entries: with the folders listed
 * so far, the places a move or an upload conflict offers. */
export function searchedFolders(queryClient: QueryClient): FileNode[] {
  const found = queryClient.getQueryData<FileSearchResult>(MENTION_INDEX_KEY);
  return (found?.entries ?? [])
    .filter((e) => e.is_dir)
    .map((e) => ({
      path: e.path,
      name: e.path.slice(e.path.lastIndexOf("/") + 1),
      is_dir: true,
      size: 0,
      modified_at: 0,
    }));
}

/** After the member's own change at `paths`: refresh the folders that
 * show them (every folder above each, as a new subfolder may appear at any
 * level). Only the folders on screen are fetched again. */
export function invalidateFoldersOf(
  queryClient: QueryClient,
  paths: readonly string[],
): Promise<void> {
  const folders = new Set(paths.flatMap(foldersAbove));
  return Promise.all(
    [...folders].map((folder) =>
      queryClient.invalidateQueries({
        queryKey: folderKey(folder),
        exact: true,
      }),
    ),
  ).then(() => undefined);
}

function isNotFound(err: unknown): boolean {
  return err instanceof Error && /^404\b/.test(err.message);
}

/** The entries of `folders` as they are now, fetched afresh: a folder that
 * is not there holds nothing. A check that must not miss an entry (an
 * upload's conflicts) reads these, never a folder it has not listed. */
export async function freshEntries(
  queryClient: QueryClient,
  folders: readonly string[],
): Promise<FileNode[]> {
  const listings = await Promise.all(
    [...new Set(folders)].map((folder) =>
      queryClient
        .fetchQuery({
          queryKey: folderKey(folder),
          queryFn: () => api.listFolder(folder),
        })
        .catch((err: unknown) => {
          if (isNotFound(err)) return null;
          throw err;
        }),
    ),
  );
  return listings.flatMap((listing) => listing?.entries ?? []);
}
