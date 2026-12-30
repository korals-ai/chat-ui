import { pageAccount } from "@/auth/accountScope";
import {
  readLandingDraft,
  saveLandingDraft,
  type LandingDraft,
} from "@/lib/composerDrafts";
import { stash, takeStashed } from "@/lib/signInStash";

// The landing's unsent text is held in memory; a sign-in leaves the page, so
// it is stored for the page load that follows and put back there, unsent.

const NAME = "landingDraft";

export function keepLandingDraft(account = pageAccount()): void {
  const draft = readLandingDraft();
  if (draft) stash(NAME, draft, account);
}

export function restoreLandingDraft(): void {
  const kept = takeStashed(NAME, parseDraft);
  // A text this page load already brought (?ask=) is the newer one.
  if (kept && !readLandingDraft()) saveLandingDraft(kept);
}

function parseDraft(value: unknown): LandingDraft | null {
  if (typeof value !== "object" || value === null) return null;
  const { text, visibility, agent } = value as Partial<
    Record<keyof LandingDraft, unknown>
  >;
  if (typeof text !== "string") return null;
  return {
    text,
    visibility: visibility === "private" ? "private" : "team",
    agent: typeof agent === "string" && agent ? agent : null,
  };
}
