import { SIGNED_OUT, pageAccount, workspaceKey } from "@/auth/accountScope";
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
  const key = workspaceKey(NAME);
  try {
    sessionStorage.setItem(key, JSON.stringify(pending));
  } catch {
    // Storage unavailable: the message is not kept across the sign-in.
  }
}

export function takePendingFirstMessage(): PendingFirstMessage | null {
  const keys = [workspaceKey(NAME)];
  if (pageAccount().user !== null) keys.push(workspaceKey(NAME, SIGNED_OUT));
  for (const key of keys) {
    const pending = take(key);
    if (pending) return pending;
  }
  return null;
}

function take(key: string): PendingFirstMessage | null {
  let raw: string | null;
  try {
    raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    return parsePending(JSON.parse(raw));
  } catch {
    return null;
  }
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
