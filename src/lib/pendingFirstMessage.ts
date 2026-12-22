import { stash, takeStashed } from "@/lib/signInStash";
import type { ComposerSubmitOptions } from "@/pages/Workspace/EmptyChatState";

// A first message sent before the session is ready waits in this tab until
// it is. It is sent only in the account it was typed in, or, typed while
// signed out, by whoever signs in next here.

const NAME = "pendingFirstMessage";

interface PendingFirstMessage {
  text: string;
  options: ComposerSubmitOptions;
}

export function stashPendingFirstMessage(pending: PendingFirstMessage): void {
  stash(NAME, pending);
}

export function takePendingFirstMessage(): PendingFirstMessage | null {
  return takeStashed(NAME, parsePending);
}

function parsePending(value: unknown): PendingFirstMessage | null {
  if (typeof value !== "object" || value === null) return null;
  const { text, options } = value as { text?: unknown; options?: unknown };
  if (typeof text !== "string" || !text) return null;
  const o = (options ?? {}) as Partial<
    Record<keyof ComposerSubmitOptions, unknown>
  >;
  return {
    text,
    options: {
      intelligence: o.intelligence === "extended" ? "extended" : "standard",
      model: typeof o.model === "string" ? o.model : "",
      memoryEnabled:
        typeof o.memoryEnabled === "boolean" ? o.memoryEnabled : true,
      visibility: o.visibility === "private" ? "private" : "team",
      agent: typeof o.agent === "string" && o.agent ? o.agent : null,
    },
  };
}
