import { parseToolName } from "@/lib/toolName";

// The browser tool's ask_for_help: the agent waits until the person takes control of the chat's
// browser, so while the call has no result the chat shows a help card.
export const ASK_FOR_HELP_TOOL = "mcp__browser__browser-ask_for_help";
// How a chat from when every gateway server shared one entry names it.
export const GATEWAY_ASK_FOR_HELP_TOOL = "mcp__bifrost__browser-ask_for_help";
// How a chat from before the gateway names the same tool.
export const OLD_ASK_FOR_HELP_TOOL =
  "mcp__workspace-tool-browser__ask_for_help";

export function isAskForHelpTool(name: string): boolean {
  const parsed = parseToolName(name);
  return (
    parsed !== null &&
    parsed.platform &&
    parsed.server === "browser" &&
    parsed.tool === "ask_for_help"
  );
}

export function helpReason(args: unknown): string {
  if (typeof args !== "object" || args === null) return "";
  const reason = (args as Record<string, unknown>).reason;
  return typeof reason === "string" ? reason.trim() : "";
}

type LoosePart = { type?: unknown; toolName?: unknown; result?: unknown };

export function isAskForHelpCardPart(raw: unknown): boolean {
  if (typeof raw !== "object" || raw === null) return false;
  const part = raw as LoosePart;
  return (
    part.type === "tool-call" &&
    typeof part.toolName === "string" &&
    isAskForHelpTool(part.toolName) &&
    part.result === undefined
  );
}
