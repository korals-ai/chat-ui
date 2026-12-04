import { APP_SLUG } from "@/lib/apps";

// The agent's show_app tool: the
// card is drawn from the call's arguments once the tool answered.
export const SHOW_APP_TOOL = "mcp__apps__show_app";

const SHOW_PATH_MAX = 2048;

export function shownAppSlug(args: unknown): string | null {
  if (typeof args !== "object" || args === null) return null;
  const app = (args as Record<string, unknown>).app;
  return typeof app === "string" && APP_SLUG.test(app) ? app : null;
}

// The path and query the card opens, checked as the tool checks it: a path on
// the app's own host (never //host or /\host), no fragment or whitespace, not
// under the pass routes. The transcript's arguments are data, so anything
// else is no card at all rather than a frame pointed somewhere else.
export function shownAppPath(args: unknown): string | null {
  if (typeof args !== "object" || args === null) return null;
  const path = (args as Record<string, unknown>).path;
  if (path === undefined) return "/";
  if (typeof path !== "string" || path.length > SHOW_PATH_MAX) return null;
  if (!/^\/[^\s#\\]*$/.test(path)) return null;
  if (path.startsWith("//") || path.startsWith("/.well-known/")) return null;
  return path;
}

type LoosePart = {
  type?: unknown;
  toolName?: unknown;
  args?: unknown;
  result?: unknown;
  isError?: unknown;
};

export function isShowAppCardPart(raw: unknown): boolean {
  if (typeof raw !== "object" || raw === null) return false;
  const part = raw as LoosePart;
  return (
    part.type === "tool-call" &&
    part.toolName === SHOW_APP_TOOL &&
    part.result !== undefined &&
    part.isError !== true &&
    shownAppSlug(part.args) !== null &&
    shownAppPath(part.args) !== null
  );
}
