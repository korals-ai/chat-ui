import type { QueryClient } from "@tanstack/react-query";

import { api, WorkspaceParkedError } from "@/lib/api";
import { folderWirePath } from "@/lib/folderPath";
import {
  backgroundPollsHeld,
  humanInputCount,
  noteBackgroundParked,
} from "@/lib/idlePresence";
import type { Chat, FolderListing } from "@/types";

const LIST_POLL_INTERVAL_MS = 5000;

interface InputCursor {
  humanInputsSeen: number;
}

interface PollGuard extends InputCursor {
  inFlight: boolean;
}

export function newInputCursor(): InputCursor {
  return { humanInputsSeen: humanInputCount() };
}

export function newPollGuard(): PollGuard {
  return { ...newInputCursor(), inFlight: false };
}

interface PollSend {
  humanInputs: number;
  foreground: boolean;
}

function claimPollSend(cursor: InputCursor): PollSend {
  const humanInputs = humanInputCount();
  const foreground = humanInputs !== cursor.humanInputsSeen;
  cursor.humanInputsSeen = humanInputs;
  return { humanInputs, foreground };
}

export async function pollFileContent(
  path: string,
  guard: PollGuard,
): Promise<Response | null> {
  if (guard.inFlight) return null;
  guard.inFlight = true;
  const send = claimPollSend(guard);
  try {
    if (send.foreground) return await api.fetchFileContent(path);
    return await api.fetchFileContentInBackground(path);
  } catch (err) {
    if (err instanceof WorkspaceParkedError) {
      noteBackgroundParked(send.humanInputs);
      return null;
    }
    throw err;
  } finally {
    guard.inFlight = false;
  }
}

export async function pollList<T>(
  cached: T | undefined,
  cursor: InputCursor,
  foreground: () => Promise<T>,
  background: () => Promise<T>,
): Promise<T> {
  const send = claimPollSend(cursor);
  if (cached === undefined || send.foreground) return foreground();
  try {
    return await background();
  } catch (err) {
    if (err instanceof WorkspaceParkedError) {
      noteBackgroundParked(send.humanInputs);
      return cached;
    }
    throw err;
  }
}

export function listPollInterval(): number | false {
  return backgroundPollsHeld() ? false : LIST_POLL_INTERVAL_MS;
}

const CHATS_KEY = ["chats"] as const;
// One cursor per folder: each folder's poll decides foreground or background
// on the human input since its own last send.
const folderCursors = new Map<string, InputCursor>();
const chatsCursor = newInputCursor();

export function __resetForTests(): void {
  folderCursors.clear();
  chatsCursor.humanInputsSeen = humanInputCount();
}

/** The query key of one folder's listing ("" is the files root). Every
 * folder's key starts with "files", so invalidating ["files"] refetches
 * every folder on screen, and only those. */
export function folderKey(folder: string) {
  return ["files", folderWirePath(folder)] as const;
}

function folderCursor(folder: string): InputCursor {
  let cursor = folderCursors.get(folder);
  if (!cursor) {
    cursor = newInputCursor();
    folderCursors.set(folder, cursor);
  }
  return cursor;
}

/** One folder's listing, polled like the chats list: in the foreground
 * after the member's own input, in the background otherwise. */
export function folderListQuery(queryClient: QueryClient, folder: string) {
  const queryKey = folderKey(folder);
  return {
    queryKey,
    queryFn: () =>
      pollList(
        queryClient.getQueryData<FolderListing>(queryKey),
        folderCursor(folder),
        () => api.listFolder(folder),
        () => api.listFolderInBackground(folder),
      ),
  };
}

export function chatsListQuery(queryClient: QueryClient) {
  return {
    queryKey: CHATS_KEY,
    queryFn: () =>
      pollList(
        queryClient.getQueryData<Chat[]>(CHATS_KEY),
        chatsCursor,
        api.listChats,
        api.listChatsInBackground,
      ),
  };
}
