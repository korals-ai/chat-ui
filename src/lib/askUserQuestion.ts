export const ASK_USER_QUESTION_TOOL = "AskUserQuestion";

interface AskedQuestion {
  question: string;
  header?: string;
}

export interface AskQuestionInput {
  question: string;
  header?: string;
  options: { label: string; description?: string; preview?: string }[];
  multiSelect?: boolean;
}

export function askQuestionInputs(input: unknown): AskQuestionInput[] {
  if (typeof input !== "object" || input === null) return [];
  const raw = (input as { questions?: unknown }).questions;
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (q): q is AskQuestionInput =>
      typeof q === "object" &&
      q !== null &&
      typeof (q as { question?: unknown }).question === "string" &&
      Array.isArray((q as { options?: unknown }).options),
  );
}

export function hasPreviewLayout(q: AskQuestionInput): boolean {
  return (
    !q.multiSelect &&
    q.options.some((o) => typeof o.preview === "string" && o.preview !== "")
  );
}

type LoosePart = {
  type?: unknown;
  toolName?: unknown;
  args?: unknown;
  result?: unknown;
};

export function isAskUserQuestionPart(raw: unknown): boolean {
  if (typeof raw !== "object" || raw === null) return false;
  const part = raw as LoosePart;
  return part.type === "tool-call" && part.toolName === ASK_USER_QUESTION_TOOL;
}

export function askedQuestionsFromArgs(args: unknown): AskedQuestion[] {
  if (typeof args !== "object" || args === null) return [];
  const raw = (args as { questions?: unknown }).questions;
  if (!Array.isArray(raw)) return [];
  const out: AskedQuestion[] = [];
  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) continue;
    const { question, header } = entry as {
      question?: unknown;
      header?: unknown;
    };
    if (typeof question !== "string" || question.length === 0) continue;
    out.push(
      typeof header === "string" && header.length > 0
        ? { question, header }
        : { question },
    );
  }
  return out;
}

const RESULT_TAILS = [
  ". You can now continue with these answers in mind.",
  ". Read the answers carefully — they may request clarification, changes, or that you not proceed — and follow what they actually say.",
];
const PREVIEW_MARKER = " selected preview:";
const NOTES_MARKER = " notes: ";
const NO_OPTION = "(no option selected)";

interface AskedAnswer {
  choice: string;
  note?: string;
}

function splitAnswer(raw: string): AskedAnswer {
  let rest = raw;
  let note = "";
  const notesAt = rest.lastIndexOf(NOTES_MARKER);
  if (notesAt >= 0) {
    note = rest.slice(notesAt + NOTES_MARKER.length).trim();
    rest = rest.slice(0, notesAt);
  }
  const previewAt = rest.indexOf(PREVIEW_MARKER);
  if (previewAt >= 0) rest = rest.slice(0, previewAt);
  let choice = rest.trim();
  if (choice.startsWith('"') && choice.endsWith('"') && choice.length >= 2) {
    choice = choice.slice(1, -1);
  }
  if (choice === NO_OPTION) choice = "";
  return note ? { choice, note } : { choice };
}

function resultText(result: unknown): string {
  if (typeof result === "string") return result;
  if (Array.isArray(result)) {
    return result
      .map((block) =>
        typeof block === "object" &&
        block !== null &&
        typeof (block as { text?: unknown }).text === "string"
          ? (block as { text: string }).text
          : "",
      )
      .join("");
  }
  return "";
}

export function askUserAnswersFromResult(
  questions: readonly AskedQuestion[],
  result: unknown,
): Map<string, AskedAnswer> {
  const text = resultText(result);
  const answers = new Map<string, AskedAnswer>();
  if (!text) return answers;

  const anchors = questions
    .map((q) => ({ question: q.question, marker: `"${q.question}"=` }))
    .map((a) => ({ ...a, at: text.indexOf(a.marker) }))
    .filter((a) => a.at >= 0)
    .sort((a, b) => a.at - b.at);

  anchors.forEach((anchor, i) => {
    const start = anchor.at + anchor.marker.length;
    const next = anchors[i + 1];
    let raw = text.slice(start, next ? next.at : undefined);
    if (!next) {
      const tail = RESULT_TAILS.find((t) => raw.endsWith(t));
      if (tail) raw = raw.slice(0, -tail.length);
    }
    answers.set(anchor.question, splitAnswer(raw.replace(/,\s*$/, "")));
  });
  return answers;
}
