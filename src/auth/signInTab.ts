import { routePath, withBase } from "@/lib/basePath";
import { newChatRoute } from "@/pages/Workspace/askParam";

// The sign-in page refuses to be framed. When another site shows this app in
// a frame, signing in happens in a tab of its own, on this same address, and
// the framed page picks the session up (FramedSession).

// Only the direct parent counts: a frame of our own (silent renewal) inside
// a framed page has a parent on this origin.
export function framedByAnotherSite(win: Window = window): boolean {
  if (win.parent === win) return false;
  try {
    return win.parent.location.origin !== win.location.origin;
  } catch {
    return true;
  }
}

// The hidden frame of a silent sign-in runs this whole app, in the same tab
// storage as the page that waits for its answer.
export function silentAnswerFrame(win: Window = window): boolean {
  return (
    win.parent !== win &&
    !framedByAnotherSite(win) &&
    routePath(win.location.pathname) === "/auth/callback"
  );
}

// The tab opens with the text typed so far; the person signs in and sends
// there.
export function openSignInTab(): void {
  window.open(withBase(newChatRoute()), "_blank", "noopener");
}
