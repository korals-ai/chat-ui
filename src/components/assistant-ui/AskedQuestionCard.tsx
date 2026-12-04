import { CornerDownRight, HelpCircle, MessageSquareQuote } from "lucide-react";
import { useMemo, type FC } from "react";
import type { ToolCallMessagePartComponent } from "@assistant-ui/react";

import {
  askUserAnswersFromResult,
  askedQuestionsFromArgs,
} from "@/lib/askUserQuestion";
import { detectDir } from "@/lib/detectDir";
import { t } from "@/i18n";

export const AskedQuestionCard: FC<{
  args: Record<string, unknown>;
  result: unknown;
  isError: boolean;
}> = ({ args, result, isError }) => {
  const questions = useMemo(() => askedQuestionsFromArgs(args), [args]);
  const answers = useMemo(
    () => askUserAnswersFromResult(questions, result),
    [questions, result],
  );
  if (result === undefined || questions.length === 0) return null;
  const skipped = isError || answers.size === 0;

  return (
    <div
      role="group"
      aria-label={
        skipped ? t("chatQuestionSkippedLabel") : t("chatQuestionAnsweredLabel")
      }
      className="my-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5"
    >
      <div className="mb-1.5 flex items-center gap-1.5 font-mono text-caption uppercase tracking-wider text-[var(--color-text-dim)]">
        <HelpCircle size={12} aria-hidden />
        {skipped ? t("chatQuestionSkipped") : t("chatQuestionAnswered")}
      </div>
      <div className="space-y-2.5">
        {questions.map((q) => {
          const answer = answers.get(q.question);
          return (
            <div key={q.question}>
              {q.header && (
                <div className="mb-0.5 inline-block rounded bg-[var(--color-surface-2)] px-1.5 py-0.5 font-mono text-caption uppercase tracking-wider text-[var(--color-text-dim)]">
                  {q.header}
                </div>
              )}
              <div dir={detectDir(q.question)} className="text-[13px]">
                {q.question}
              </div>
              {answer !== undefined && answer.choice && (
                <div className="mt-1 flex items-start gap-1.5 text-[13px] font-medium">
                  <CornerDownRight
                    size={13}
                    className="mt-0.5 shrink-0 text-[var(--color-accent)]"
                    aria-hidden
                  />
                  <span
                    dir={detectDir(answer.choice)}
                    className="wrap-break-word"
                  >
                    {answer.choice}
                  </span>
                </div>
              )}
              {answer?.note && (
                <div className="mt-1 flex items-start gap-1.5 text-[13px]">
                  <MessageSquareQuote
                    size={13}
                    className="mt-0.5 shrink-0 text-[var(--color-text-dim)]"
                    aria-hidden
                  />
                  <span
                    dir={detectDir(answer.note)}
                    className="wrap-break-word italic text-[var(--color-text-dim)]"
                  >
                    {answer.note}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AskedQuestionToolUI: ToolCallMessagePartComponent = (part) => (
  <AskedQuestionCard
    args={part.args as Record<string, unknown>}
    result={part.result}
    isError={part.isError === true}
  />
);
