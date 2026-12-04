import { createContext } from "react";
import { create } from "zustand";

import type { CoBrowseActivity } from "@/hooks/useCoBrowseActive";

// Whether the browser view shows is the user's choice: a live browser turn
// opens it, and only the user closes it. A closed view stays closed across
// reloads and chat switches until a NEW turn uses the browser; the latest
// browser step, the help card, the header while the agent browses and the
// log open it again.

const CLOSED_KEY = "cobrowse.closedTurn";
// Note: unbounded map of chatId -> turn id; prune if it ever grows large.

function readClosed(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(CLOSED_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

function writeClosed(closed: Record<string, string>): void {
  try {
    window.localStorage.setItem(CLOSED_KEY, JSON.stringify(closed));
  } catch {
    // Storage unavailable: the choice holds for this page only.
  }
}

interface CoBrowseViewStore {
  closed: Record<string, string>;
  opened: Record<string, true>;
  // Chats whose person holds the browser (from the open view's frames).
  controlled: Record<string, true>;
  close: (chatId: string, turn: string) => void;
  open: (chatId: string) => void;
  setControlled: (chatId: string, held: boolean) => void;
}

// Open is per chat, not per turn: once shown, the view stays until the user
// minimises or stops it; a turn ending never closes it.
export const useCoBrowseView = create<CoBrowseViewStore>((set) => ({
  closed: typeof window === "undefined" ? {} : readClosed(),
  opened: {},
  controlled: {},
  close: (chatId, turn) =>
    set((s) => {
      const closed = { ...s.closed, [chatId]: turn };
      writeClosed(closed);
      const opened = { ...s.opened };
      delete opened[chatId];
      return { closed, opened };
    }),
  open: (chatId) =>
    set((s) => {
      const closed = { ...s.closed };
      delete closed[chatId];
      writeClosed(closed);
      return { closed, opened: { ...s.opened, [chatId]: true } };
    }),
  setControlled: (chatId, held) =>
    set((s) => {
      if ((s.controlled[chatId] === true) === held) return s;
      const controlled = { ...s.controlled };
      if (held) controlled[chatId] = true;
      else delete controlled[chatId];
      return { controlled };
    }),
}));

type CoBrowseVisibility = "shown" | "available" | "none";

export function coBrowseVisibility(
  activity: CoBrowseActivity,
  closedTurn: string | undefined,
  opened: boolean,
): CoBrowseVisibility {
  const turn = activity.browserTurn;
  if (!turn) return "none";
  if (closedTurn === turn) return "available";
  if (opened || activity.live) return "shown";
  return "available";
}

// A live turn's first browser step puts the view in front once: on a phone
// the chat sheet closes. The Chat switch brings the chat back, and the same
// turn never forces the view again.
export function revealsBrowser(
  activity: CoBrowseActivity,
  view: CoBrowseVisibility,
  revealed: ReadonlySet<string>,
): boolean {
  const turn = activity.browserTurn;
  return (
    activity.live && view === "shown" && turn !== null && !revealed.has(turn)
  );
}

// What the open view's status strip says: who drives, and the one button
// that changes it. "starting", "reconnecting", "closed" and "pageClosed" are
// the connecting state's wordings.
export type CoBrowseStripState =
  | "starting"
  | "reconnecting"
  | "closed"
  | "pageClosed"
  | "needsYou"
  | "inControl"
  | "browsing"
  | "finished";

export function coBrowseStripState(v: {
  conn: "connecting" | "open" | "warming" | "reconnecting" | "closed";
  hasFrame: boolean;
  /** The chat's tab count, null until the pool told it. */
  tabs: number | null;
  paused: boolean;
  help: string | null;
  live: boolean;
}): CoBrowseStripState {
  if (v.conn === "closed") return "closed";
  if (v.conn === "reconnecting") return "reconnecting";
  if (v.conn !== "open") return "starting";
  if (v.tabs === 0 && !v.live && !v.paused) return "pageClosed";
  if (!v.hasFrame) return "starting";
  if (v.paused) return "inControl";
  if (v.help) return "needsYou";
  return v.live ? "browsing" : "finished";
}

// The active chat's browser, for the chat's own surfaces: the Open browser
// chip on the latest browser turn, and the live line while the person holds
// the browser.
export interface CoBrowseChat {
  browserTurn: string | null;
  viewShown: boolean;
  inControl: boolean;
}

export const CoBrowseChatContext = createContext<CoBrowseChat>({
  browserTurn: null,
  viewShown: false,
  inControl: false,
});
