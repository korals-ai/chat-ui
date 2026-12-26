import { routePath } from "@/lib/basePath";
import { readLandingDraft, saveLandingDraft } from "@/lib/composerDrafts";

import { writeNav } from "./navParams";

// A link can open the app with a starting text: /?ask=<text> fills the new
// chat's composer. It never sends: the text is whatever the link's author
// wrote, so only the person's own press starts a chat with it.

const ASK_PARAM = "ask";
export const ASK_MAX_CHARS = 2000;

export function startingText(raw: string): string {
  // A cut in the middle of a surrogate pair would leave half a character.
  return raw
    .trim()
    .slice(0, ASK_MAX_CHARS)
    .replace(/[\uD800-\uDBFF]$/, "");
}

// Runs once per page load, before the router reads the address: the text
// becomes the landing's draft and the address loses the parameter, so a
// reload or Back does not fill the composer again.
export function takeAskParam(win: Window = window): void {
  const url = new URL(win.location.href);
  const raw = url.searchParams.get(ASK_PARAM);
  if (routePath(url.pathname) !== "/" || raw === null) return;
  url.searchParams.delete(ASK_PARAM);
  const text = startingText(raw);
  if (text) {
    saveLandingDraft({ text, visibility: "team", agent: null });
    // The landing shows only while no chat and no page is open.
    url.search = writeNav(url.searchParams, {
      chatId: null,
      view: null,
      scheduleId: null,
      appSlug: null,
    }).toString();
  }
  win.history.replaceState(win.history.state, "", url);
}

// The new chat's address carrying the landing's unsent text. A text over
// the limit stays behind whole rather than arrive cut without a word.
export function newChatRoute(): string {
  const text = readLandingDraft()?.text.trim() ?? "";
  if (!text || text.length > ASK_MAX_CHARS) return "/";
  return `/?${new URLSearchParams({ [ASK_PARAM]: text }).toString()}`;
}
