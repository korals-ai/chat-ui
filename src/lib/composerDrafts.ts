import type { Visibility } from "@/types";

// Opening or closing a file swaps the page layout, which remounts the chat
// pane and its composer. Unsent text lives here so the remount restores it.
// In memory only: a reload or a workspace switch still drops it, so a pending
// update never reloads the page by itself while any is here. A sign-in keeps
// the landing's (keptLandingDraft.ts).

export interface LandingDraft {
  text: string;
  visibility: Visibility;
  /** The agent role picked for the chat being started; null: none. */
  agent: string | null;
}

const chatDrafts = new Map<string, string>();
let landingDraft: LandingDraft | null = null;

export function readChatDraft(chatId: string): string {
  return chatDrafts.get(chatId) ?? "";
}

export function saveChatDraft(chatId: string, text: string): void {
  if (text) chatDrafts.set(chatId, text);
  else chatDrafts.delete(chatId);
}

export function readLandingDraft(): LandingDraft | null {
  return landingDraft;
}

export function saveLandingDraft(draft: LandingDraft | null): void {
  landingDraft = draft;
}

export function hasUnsentText(): boolean {
  return chatDrafts.size > 0 || Boolean(landingDraft?.text);
}
