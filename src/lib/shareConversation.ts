import type { TimelineItem } from "@/lib/chatSessionPool";

interface TranscriptMessage {
  role: string;
  content: readonly { type: string; text?: string }[];
}

// The conversation as plain text: each message's text under its speaker's
// name. Tool steps, files and thinking stay out.
export function conversationText(
  messages: readonly TranscriptMessage[],
  names: { user: string; assistant: string },
): string {
  return messages
    .map((m) => {
      const text = m.content
        .flatMap((p) =>
          p.type === "text" && p.text?.trim() ? [p.text.trim()] : [],
        )
        .join("\n\n");
      if (!text) return "";
      return `${m.role === "user" ? names.user : names.assistant}:\n${text}`;
    })
    .filter(Boolean)
    .join("\n\n");
}

type ShareOutcome = "shared" | "copied" | "cancelled";

// The system share sheet where there is one (a phone's messaging apps, mail, …),
// else the clipboard. A dismissed sheet is the person's choice, not an error.
export async function shareConversation(text: string): Promise<ShareOutcome> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ text });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError")
        return "cancelled";
    }
  }
  await navigator.clipboard.writeText(text);
  return "copied";
}

// The session timeline as transcript messages: consecutive texts from the
// same side join into one message. A delegated role's words are not the
// lead's reply, so they stay out.
export function timelineTranscript(
  timeline: readonly TimelineItem[],
): TranscriptMessage[] {
  const out: { role: string; content: { type: string; text: string }[] }[] = [];
  for (const item of timeline) {
    if (item.kind !== "user" && item.kind !== "assistant_text") continue;
    if (item.kind === "assistant_text" && item.parentToolUseId) continue;
    const role = item.kind === "user" ? "user" : "assistant";
    const last = out.at(-1);
    if (last && last.role === role && role === "assistant")
      last.content.push({ type: "text", text: item.text });
    else out.push({ role, content: [{ type: "text", text: item.text }] });
  }
  return out;
}
