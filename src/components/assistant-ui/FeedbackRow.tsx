import { useAuiState } from "@assistant-ui/react";
import { Angry, Frown, Laugh, Meh, Smile, type LucideIcon } from "lucide-react";
import { useState, type FC } from "react";
import { useSearchParams } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { t, type MessageKey } from "@/i18n";
import {
  promptIdBefore,
  useChatFeedback,
  useRateReply,
} from "@/lib/replyFeedback";
import { cn } from "@/lib/utils";
import { readNav } from "@/pages/Workspace/navParams";

const FACES: readonly {
  rating: number;
  icon: LucideIcon;
  label: MessageKey;
}[] = [
  { rating: 1, icon: Angry, label: "chatFeedbackRating1" },
  { rating: 2, icon: Frown, label: "chatFeedbackRating2" },
  { rating: 3, icon: Meh, label: "chatFeedbackRating3" },
  { rating: 4, icon: Smile, label: "chatFeedbackRating4" },
  { rating: 5, icon: Laugh, label: "chatFeedbackRating5" },
];

const REASON_MAX = 500;

// Five faces under the latest finished reply, then an optional "why?".
// Mounted by AssistantMessage only for the last reply of a finished turn.
export const FeedbackRow: FC = () => {
  const [searchParams] = useSearchParams();
  const chatId = readNav(searchParams).chatId;
  const messageId = useAuiState((s) =>
    promptIdBefore(s.thread.messages, s.message.id),
  );
  if (chatId === null || messageId === null) return null;
  return <ReplyFeedback chatId={chatId} messageId={messageId} />;
};

// The row for one reply, by the entry id of the prompt it answered.
export function ReplyFeedback({
  chatId,
  messageId,
}: {
  chatId: string;
  messageId: string;
}) {
  const feedback = useChatFeedback(chatId);
  const rate = useRateReply(chatId);
  const saved = feedback.data?.find((f) => f.message_id === messageId);
  const [picked, setPicked] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [reasonSent, setReasonSent] = useState(false);
  const rating = picked ?? saved?.rating ?? null;
  const thanked = reasonSent || (picked === null && Boolean(saved?.reason));

  const pick = (value: number) => {
    setPicked(value);
    setReasonSent(false);
    rate.mutate({ messageId, rating: value });
  };
  const sendReason = () => {
    if (rating === null) return;
    rate.mutate(
      { messageId, rating, reason: reason.trim() },
      { onSuccess: () => setReasonSent(true) },
    );
  };

  return (
    <div
      role="group"
      aria-label={t("chatFeedbackLabel")}
      data-testid="reply-feedback"
      className="mt-1 flex flex-col gap-1.5 text-caption text-muted-foreground"
    >
      <div className="flex flex-wrap items-center gap-1">
        <span className="me-1">{t("chatFeedbackQuestion")}</span>
        {FACES.map(({ rating: value, icon: Icon, label }) => (
          <button
            key={value}
            type="button"
            aria-label={t(label)}
            title={t(label)}
            aria-pressed={rating === value}
            disabled={rate.isPending}
            onClick={() => pick(value)}
            className={cn(
              "flex size-8 items-center justify-center rounded-full pointer-coarse:size-11 transition-colors duration-150 hover:bg-[var(--color-hover)] active:bg-[var(--color-hover)] disabled:opacity-60",
              rating === value &&
                "bg-[var(--color-accent)]/12 text-[var(--color-accent)] hover:bg-[var(--color-accent)]/12",
            )}
          >
            <Icon className="size-4" aria-hidden />
          </button>
        ))}
      </div>
      {rating !== null && !thanked && (
        <form
          className="flex max-w-md flex-col gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            sendReason();
          }}
        >
          <label htmlFor={`feedback-why-${messageId}`}>
            {t("chatFeedbackWhy")}
          </label>
          <Textarea
            id={`feedback-why-${messageId}`}
            dir="auto"
            value={reason}
            maxLength={REASON_MAX}
            rows={2}
            onChange={(event) => setReason(event.target.value)}
            className="min-h-0"
          />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            className="self-start"
            disabled={rate.isPending || reason.trim() === ""}
          >
            {t("chatFeedbackSend")}
          </Button>
        </form>
      )}
      {thanked && <p role="status">{t("chatFeedbackThanks")}</p>}
      {rate.isError && (
        <p role="alert" className="text-destructive">
          {t("chatFeedbackFailed")}
        </p>
      )}
    </div>
  );
}
