/* eslint-disable react-refresh/only-export-components -- context module: the
   useFileMentionIndex hook belongs with the provider + module-local context
   it reads. Splitting it into a sibling adds import churn for a dev-only Fast
   Refresh boundary — not worth it. */
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { newInputCursor, pollList } from "@/lib/backgroundPoll";
import { subscribeTurnComplete } from "@/lib/chatSessionPool";
import {
  buildFileIndex,
  EMPTY_FILE_INDEX,
  type FileIndex,
} from "@/lib/fileMentions";
import type { FileSearchResult } from "@/types";

// One bounded search across the workspace (every name, at most this many),
// again at most once a minute and after every chat turn (the agent writes
// files). Polled like the lists: the first load, and the first after the
// member's own input, in the foreground; the rest in the background, which
// never wakes a parked workspace and keeps the index it has.
const MENTION_SEARCH_LIMIT = 5000;
const MENTION_INDEX_STALE_MS = 60_000;
export const MENTION_INDEX_KEY = ["file-mention-index"] as const;
const mentionCursor = newInputCursor();

const FileMentionContext = createContext<FileIndex>(EMPTY_FILE_INDEX);

export function FileMentionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: MENTION_INDEX_KEY,
    queryFn: () =>
      pollList(
        queryClient.getQueryData<FileSearchResult>(MENTION_INDEX_KEY),
        mentionCursor,
        () => api.searchFiles("", MENTION_SEARCH_LIMIT),
        () => api.searchFilesInBackground("", MENTION_SEARCH_LIMIT),
      ),
    staleTime: MENTION_INDEX_STALE_MS,
  });
  useEffect(
    () =>
      subscribeTurnComplete(() => {
        void queryClient.invalidateQueries({ queryKey: MENTION_INDEX_KEY });
      }),
    [queryClient],
  );
  const index = useMemo(
    () => (data ? buildFileIndex(data) : EMPTY_FILE_INDEX),
    [data],
  );
  return (
    <FileMentionContext.Provider value={index}>
      {children}
    </FileMentionContext.Provider>
  );
}

export function useFileMentionIndex(): FileIndex {
  return useContext(FileMentionContext);
}
