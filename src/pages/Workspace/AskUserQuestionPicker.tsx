import { useState } from "react";
import { Check, HelpCircle } from "lucide-react";
import type { ToolApprovalAnswer } from "@assistant-ui/react";

import { t } from "@/i18n";
import { askQuestionInputs, hasPreviewLayout } from "@/lib/askUserQuestion";
import { questionId } from "@/runtime/toolApproval";

import { AskUserQuestionPreviewPane } from "./AskUserQuestionPreviewPane";
import { InlinePromptCard } from "./InlinePromptCard";

interface Props {
  input: Record<string, unknown>;
  onAnswer: (answers: Record<string, ToolApprovalAnswer>) => void;
  onSkip: () => void;
}

function PickMark({ multi, checked }: { multi: boolean; checked: boolean }) {
  return (
    <span
      aria-hidden
      className={
        "mt-0.5 flex size-4 shrink-0 items-center justify-center border transition-colors " +
        (multi ? "rounded-[4px] " : "rounded-full ") +
        (checked
          ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-accent-foreground)]"
          : "border-[var(--color-border)] bg-[var(--color-background)]")
      }
    >
      {checked &&
        (multi ? (
          <Check size={12} strokeWidth={3} />
        ) : (
          <span className="size-1.5 rounded-full bg-white" />
        ))}
    </span>
  );
}

export default function AskUserQuestionPicker({
  input,
  onAnswer,
  onSkip,
}: Props) {
  const questions = askQuestionInputs(input);

  const [picks, setPicks] = useState<Record<number, string[]>>({});
  const [otherText, setOtherText] = useState<Record<number, string>>({});
  const [otherActive, setOtherActive] = useState<Record<number, boolean>>({});
  const [focused, setFocused] = useState<Record<number, string>>({});
  const [noteText, setNoteText] = useState<Record<number, string>>({});

  const togglePick = (qi: number, label: string, multi: boolean) => {
    setOtherActive((m) => ({ ...m, [qi]: false }));
    setFocused((m) => ({ ...m, [qi]: label }));
    setPicks((prev) => {
      const cur = prev[qi] ?? [];
      if (multi) {
        return {
          ...prev,
          [qi]: cur.includes(label)
            ? cur.filter((l) => l !== label)
            : [...cur, label],
        };
      }
      return { ...prev, [qi]: [label] };
    });
  };

  const activateOther = (qi: number, multi: boolean) => {
    setOtherActive((m) => ({ ...m, [qi]: true }));
    if (!multi) setPicks((prev) => ({ ...prev, [qi]: [] }));
  };

  const typedFor = (qi: number) =>
    (hasPreviewLayout(questions[qi]!)
      ? (noteText[qi] ?? "")
      : otherActive[qi]
        ? (otherText[qi] ?? "")
        : ""
    ).trim();

  const ready = questions.every(
    (_q, qi) => (picks[qi] ?? []).length > 0 || typedFor(qi).length > 0,
  );

  const submit = () => {
    if (!ready) return;
    const answers: Record<string, ToolApprovalAnswer> = {};
    questions.forEach((_q, qi) => {
      const typed = typedFor(qi);
      answers[questionId(qi)] = {
        optionIds: picks[qi] ?? [],
        ...(typed ? { text: typed } : {}),
      };
    });
    onAnswer(answers);
  };

  if (questions.length === 0) {
    return (
      <InlinePromptCard>
        <div className="px-5 py-4 text-sm text-[var(--color-text-dim)]">
          {t("chatAskNoQuestions")}
        </div>
      </InlinePromptCard>
    );
  }

  return (
    <InlinePromptCard>
      <div className="flex items-center gap-2 border-b border-[var(--color-border)] px-5 py-3">
        <HelpCircle size={16} className="text-[var(--color-accent)]" />
        <div className="text-sm font-medium">
          {questions.length === 1
            ? t("chatAskQuickQuestion")
            : t("chatAskQuickQuestions")}
        </div>
      </div>

      <div className="max-h-[55vh] space-y-5 overflow-auto px-5 py-4">
        {questions.map((q, qi) => {
          const multi = !!q.multiSelect;
          const withPreview = hasPreviewLayout(q);
          const sel = picks[qi] ?? [];
          const focusedLabel = focused[qi] ?? sel[0] ?? null;
          const focusedOption = q.options.find((o) => o.label === focusedLabel);

          const optionList = (
            <div
              role={multi ? "group" : "radiogroup"}
              aria-label={q.question}
              className="grid gap-1.5"
            >
              {q.options.map((opt) => {
                const checked = sel.includes(opt.label);
                return (
                  <button
                    key={opt.label}
                    type="button"
                    role={multi ? "checkbox" : "radio"}
                    aria-checked={checked}
                    onClick={() => togglePick(qi, opt.label, multi)}
                    onMouseEnter={() =>
                      withPreview &&
                      setFocused((m) => ({ ...m, [qi]: opt.label }))
                    }
                    className={
                      "flex items-start gap-2.5 rounded-md border px-3 py-2 text-start transition-colors " +
                      (checked
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10"
                        : "border-[var(--color-border)] bg-[var(--color-background)] hover:bg-[var(--color-surface-2)]")
                    }
                  >
                    <PickMark multi={multi} checked={checked} />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium">
                        {opt.label}
                      </span>
                      {opt.description && (
                        <span className="mt-0.5 block text-[12px] text-[var(--color-text-dim)]">
                          {opt.description}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}

              {!withPreview && (
                <div
                  className={
                    "rounded-md border px-3 py-2 " +
                    (otherActive[qi]
                      ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10"
                      : "border-[var(--color-border)] bg-[var(--color-background)]")
                  }
                >
                  {!otherActive[qi] ? (
                    <button
                      type="button"
                      onClick={() => activateOther(qi, multi)}
                      className="w-full text-start text-[13px] text-[var(--color-text-dim)] hover:text-[var(--color-text)]"
                    >
                      {t("chatAskOther")}
                    </button>
                  ) : (
                    <input
                      autoFocus
                      type="text"
                      value={otherText[qi] ?? ""}
                      onChange={(e) =>
                        setOtherText((m) => ({ ...m, [qi]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !e.shiftKey &&
                          questions.length === 1 &&
                          ready
                        ) {
                          e.preventDefault();
                          submit();
                        }
                      }}
                      placeholder={t("chatAskTypeAnswer")}
                      className="w-full bg-transparent text-[13px] outline-none"
                    />
                  )}
                </div>
              )}
            </div>
          );

          return (
            <div key={qi}>
              {q.header && (
                <div className="mb-1 inline-block rounded bg-[var(--color-surface-2)] px-1.5 py-0.5 font-mono text-caption uppercase tracking-wider text-[var(--color-text-dim)]">
                  {q.header}
                </div>
              )}
              <div className="text-[14px]">{q.question}</div>
              {}
              <div className="mb-2 mt-0.5 text-[12px] text-[var(--color-text-dim)]">
                {multi ? t("chatAskChooseAll") : t("chatAskChooseOne")}
              </div>
              {withPreview ? (
                <div className="grid gap-3 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                  {optionList}
                  <AskUserQuestionPreviewPane
                    label={focusedOption?.label ?? null}
                    preview={focusedOption?.preview ?? null}
                    note={noteText[qi] ?? ""}
                    onNoteChange={(text) =>
                      setNoteText((m) => ({ ...m, [qi]: text }))
                    }
                  />
                </div>
              ) : (
                optionList
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-[var(--color-border)] bg-[var(--color-surface-2)] px-5 py-3">
        <button
          type="button"
          onClick={onSkip}
          className="rounded-md border border-[var(--color-border)] bg-transparent px-3 py-1.5 text-sm hover:bg-[var(--color-surface-2)]"
        >
          {t("chatAskSkip")}
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={submit}
          className={
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors " +
            (ready
              ? "bg-[var(--color-accent)] text-[var(--color-accent-foreground)] hover:bg-[var(--color-accent-hover)]"
              : "cursor-not-allowed bg-[var(--color-surface-2)] text-[var(--color-text-dim)]")
          }
        >
          {t("chatAskSendAnswer")}
        </button>
      </div>
    </InlinePromptCard>
  );
}
