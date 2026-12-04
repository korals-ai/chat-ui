import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FC,
} from "react";

import { t } from "@/i18n";
import { useAui, useAuiState } from "@assistant-ui/react";
import { BookmarkPlus, Check, TriangleAlert } from "lucide-react";

import { useCurrentChatActor } from "@/hooks/useChatActor";
import type { ContextStatus } from "@/lib/chatSessionPool";
import { cn } from "@/lib/utils";
import { ContextStatusContext } from "./contextStatus";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";

// Below this share of the context the length is not worth the space: no gauge.
const GAUGE_FROM_FRACTION = 0.8;

// The row above the composer: the length gauge once it matters, and Note key
// points once there is something to note.
export const ComposerContextBar: FC<{
  contextStatus: ContextStatus | null;
}> = ({ contextStatus }) => {
  const { canAct } = useCurrentChatActor();
  const hasUserMessage = useAuiState((s) =>
    s.thread.messages.some((m) => m.role === "user"),
  );
  const showGauge =
    contextStatus !== null && contextStatus.usedFraction >= GAUGE_FROM_FRACTION;
  const showMemorise =
    canAct && (hasUserMessage || (contextStatus?.usedFraction ?? 0) > 0);
  if (!showGauge && !showMemorise) return null;
  const gettingLong = contextStatus?.level === "getting_full";
  return (
    <div className="flex flex-col gap-1.5">
      {canAct && gettingLong && <GettingLongStrip />}
      <div className="flex items-center gap-3 px-0.5">
        {showGauge && <CapacityGauge status={contextStatus} />}
        {showMemorise && <MemoriseButton />}
      </div>
    </div>
  );
};

const GettingLongStrip: FC = () => (
  <div
    data-role="getting-long"
    className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5"
  >
    <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
    <div className="min-w-0 text-[13px]">
      <span className="font-medium text-amber-600">
        {t("chatGettingLongTitle")}
      </span>
      <p className="mt-0.5 text-sm text-[var(--color-text-dim)]">
        {t("chatGettingLongBody")}
      </p>
    </div>
  </div>
);

const CapacityGauge: FC<{ status: ContextStatus }> = ({ status }) => {
  const pct = Math.round(Math.min(Math.max(status.usedFraction, 0), 1) * 100);
  const warn = status.level === "getting_full";
  return (
    <div
      data-role="capacity-gauge"
      className="group relative flex min-w-[150px] flex-1 cursor-help items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
      tabIndex={0}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${t("chatLength")}: ${pct}%`}
    >
      <span
        className={cn(
          "shrink-0 text-caption font-medium whitespace-nowrap text-[var(--color-text-dim)]",
          warn && "text-amber-600",
        )}
      >
        {warn ? t("gettingLong") : t("chatLength")}
      </span>
      <span className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--color-border)]">
        <span
          className={cn(
            "block h-full rounded-full transition-[width] duration-500",
            warn ? "bg-amber-500" : "bg-[var(--color-accent)]/70",
          )}
          style={{ width: `${pct}%` }}
        />
      </span>
      <span className="min-w-[30px] text-end text-caption tabular-nums text-[var(--color-text-dim)]">
        {pct}%
      </span>
      <div
        role="tooltip"
        className="pointer-events-none absolute bottom-[calc(100%+8px)] start-0 z-10 w-[300px] max-w-[88vw] rounded-xl bg-[var(--color-text)] px-3 py-2.5 text-sm leading-relaxed text-[var(--color-background)] opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        <span className="font-medium">{t("whyThisMatters")}</span>{" "}
        {t("chatLengthHelp")}
      </div>
    </div>
  );
};

const MemoriseButton: FC = () => {
  const emphasise = useContext(ContextStatusContext)?.level === "getting_full";
  const aui = useAui();
  const userMessageCount = useAuiState(
    (s) => s.thread.messages.filter((m) => m.role === "user").length,
  );
  const [done, setDone] = useState(false);
  const armed = useRef(false);
  const baselineCount = useRef(0);

  useEffect(() => {
    if (armed.current && userMessageCount > baselineCount.current) {
      armed.current = false;
      setDone(true);
      const t = setTimeout(() => setDone(false), 2400);
      return () => clearTimeout(t);
    }
  }, [userMessageCount]);

  const onClick = useCallback(() => {
    aui.composer.setText(t("chatMemorisePrompt"));
    baselineCount.current = aui.thread
      .getState()
      .messages.filter((m) => m.role === "user").length;
    armed.current = true;
    setDone(false);
  }, [aui]);

  const label = done ? t("noted") : t("noteKeyPoints");
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          disabled={done}
          data-role="memorise-button"
          className={cn(
            "ms-auto flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] transition-colors pointer-coarse:h-[44px] pointer-coarse:px-3.5",
            done
              ? "cursor-default text-[var(--color-accent)]"
              : emphasise
                ? "animate-pulse bg-[var(--color-accent)] text-[var(--color-accent-foreground)] motion-reduce:animate-none hover:bg-[var(--color-accent-hover)]"
                : "text-[var(--color-text-dim)] hover:bg-[var(--color-soft)] hover:text-[var(--color-text)]",
          )}
        >
          {done ? (
            <Check className="size-3.5" />
          ) : (
            <BookmarkPlus className="size-3.5" />
          )}
          {label}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">
        {done ? t("noted") : t("noteKeyPointsHelp")}
      </TooltipContent>
    </Tooltip>
  );
};
