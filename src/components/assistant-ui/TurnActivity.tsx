import { ChevronRight, Globe, Square, SquareCheck } from "lucide-react";
import { useContext, useEffect, useState, type FC } from "react";

import { t } from "@/i18n";
import { basenameOf } from "@/lib/chatInsert";
import { writtenFilePath } from "@/lib/fileOps";
import { CoBrowseChatContext } from "@/lib/coBrowseView";
import { openBrowserViewer } from "@/lib/openBrowserBus";
import { openFileInViewer } from "@/lib/openFileBus";
import { FileTypeIcon } from "@/pages/Workspace/fileIcons";
import { detectDir } from "@/lib/detectDir";
import { describeToolCall } from "@/lib/toolActivityLabels";
import type { TurnStep } from "@/lib/turnActivityFromParts";
import {
  failedCount,
  foldedRunLabel,
  formatCount,
  formatElapsed,
  isTodoStep,
  MARK,
  spinnerFrame,
  stepResultSummary,
  type TodoItem,
} from "@/lib/turnProgress";
import { cn } from "@/lib/utils";

export const TURN_ACTIVITY_GROUP = "group-activity";

// A live run keeps its newest rows in view; older ones wait behind a button.
const LIVE_ROWS = 6;

type ToolStep = Extract<TurnStep, { kind: "tool" }>;

// Claude Code's transcript inside a reply: one row per step, a quiet result
// line under each, and once the run is over one folded line that opens it
// again ("Read 3 files, ran 2 commands"). Summary installs (ui.activity)
// show no steps at all. The chat's latest browser turn, once over, offers
// its browser again while the view is closed: one tab per chat, so an older
// turn's would show the same page as it is now.
export const StepRun: FC<{
  steps: TurnStep[];
  live: boolean;
  turnRunning?: boolean;
  summary: boolean;
}> = ({ steps, live, turnRunning = false, summary }) => {
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const [showAll, setShowAll] = useState(false);
  const coBrowse = useContext(CoBrowseChatContext);
  if (summary || steps.length === 0) return null;

  const rows = steps.filter((step) => !isTodoStep(step));
  const open = userOpen ?? live;
  const failed = failedCount(steps);
  const folded = foldedRunLabel(steps);
  const hidden = live && !showAll ? Math.max(0, rows.length - LIVE_ROWS) : 0;
  const offersBrowser =
    !turnRunning &&
    !coBrowse.viewShown &&
    rows.some(
      (step) => step.kind === "tool" && step.id === coBrowse.browserTurn,
    );

  return (
    <div
      data-testid="step-run"
      data-run-state={live ? "live" : open ? "opened" : "folded"}
      className="my-1 text-[12px]"
    >
      {!live && (
        <div className="flex max-w-full items-center gap-2">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setUserOpen(!open)}
            className="flex max-w-full items-center gap-1.5 rounded text-[var(--color-text-dim)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
          >
            <StepDot state={failed > 0 ? "failed" : "done"} />
            <bdi className="truncate">{folded}</bdi>
            {failed > 0 && (
              <span className="shrink-0 text-destructive">
                {t("chatProgressFailedCount", { n: formatCount(failed) })}
              </span>
            )}
            <ChevronRight
              aria-hidden
              className={cn(
                "ui-flip-rtl size-3 shrink-0 opacity-60 transition-transform duration-150",
                open && "ui-turned rotate-90",
              )}
            />
          </button>
          {offersBrowser && (
            <button
              type="button"
              onClick={openBrowserViewer}
              data-testid="step-open-browser"
              className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] px-1.5 py-px text-[var(--color-text-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
            >
              <Globe aria-hidden className="size-3 shrink-0" />
              {t("openBrowser")}
            </button>
          )}
        </div>
      )}
      {open && (
        <ol className={cn("flex flex-col gap-1", !live && "mt-1 ps-3")}>
          {hidden > 0 && (
            <li>
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="text-[var(--color-text-dim)] underline-offset-2 hover:text-foreground hover:underline"
              >
                {t("chatProgressEarlierSteps", { n: formatCount(hidden) })}
              </button>
            </li>
          )}
          {rows
            .slice(hidden)
            .map((step, i) =>
              step.kind === "thinking" ? (
                <ThinkingRow key={`th-${hidden + i}`} text={step.text} />
              ) : (
                <ToolRow key={step.id} step={step} live={live} />
              ),
            )}
        </ol>
      )}
    </div>
  );
};

type DotState = "running" | "done" | "failed";

const StepDot: FC<{ state: DotState }> = ({ state }) => (
  <span
    aria-hidden
    className={cn(
      "inline-block size-1.5 shrink-0 rounded-full",
      state === "running" &&
        "animate-pulse bg-[var(--color-text-dim)] motion-reduce:animate-none",
      state === "done" && "bg-[var(--color-success)]",
      state === "failed" && "bg-destructive",
    )}
  />
);

const ToolRow: FC<{ step: ToolStep; live: boolean }> = ({ step, live }) => {
  const label = describeToolCall(step.toolName, step.args);
  const state: DotState = step.isError
    ? "failed"
    : step.result === undefined && live
      ? "running"
      : "done";
  const result = stepResultSummary(step);
  const written =
    step.result !== undefined && !step.isError
      ? writtenFilePath(step.toolName, step.args)
      : null;
  return (
    <li data-step-state={state} className="flex min-w-0 gap-2">
      <span className="flex h-[1.5em] items-center">
        <StepDot state={state} />
      </span>
      <div className="min-w-0">
        <bdi
          className={cn(
            "block truncate",
            state === "running"
              ? "ui-text-shimmer text-foreground"
              : "text-[var(--color-text-dim)]",
          )}
        >
          {label}
        </bdi>
        {written && (
          <span className="flex min-w-0 items-baseline gap-1.5 text-[var(--color-text-dim)]">
            <span aria-hidden className="shrink-0 font-mono opacity-60">
              {MARK.result}
            </span>
            <button
              type="button"
              title={written}
              onClick={() => openFileInViewer(written)}
              aria-label={t("openNameInViewer", { name: basenameOf(written) })}
              className="inline-flex min-w-0 items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] px-1.5 py-px text-[var(--color-text-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
            >
              <FileTypeIcon
                name={basenameOf(written)}
                className="size-3 shrink-0"
              />
              <bdi className="truncate">{basenameOf(written)}</bdi>
            </button>
          </span>
        )}
        {result && (
          <span
            className={cn(
              "flex min-w-0 items-baseline gap-1.5",
              step.isError
                ? "text-destructive"
                : "text-[var(--color-text-dim)]",
            )}
          >
            <span aria-hidden className="shrink-0 font-mono opacity-60">
              {MARK.result}
            </span>
            <bdi className="truncate">{result}</bdi>
          </span>
        )}
      </div>
    </li>
  );
};

const ThinkingRow: FC<{ text: string }> = ({ text }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <li className="flex min-w-0 gap-2 text-[var(--color-text-dim)]">
      <span aria-hidden className="w-1.5 shrink-0 text-center leading-[1.5]">
        {MARK.thought}
      </span>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        dir={detectDir(text)}
        className={cn(
          "min-w-0 whitespace-pre-wrap text-start hover:text-foreground",
          !expanded && "line-clamp-2",
        )}
      >
        {text}
      </button>
    </li>
  );
};

const TODO_STATUS_KEY = {
  completed: "chatProgressTodoDone",
  in_progress: "chatProgressTodoNow",
  pending: "chatProgressTodoNext",
} as const;

const TodoList: FC<{ todos: TodoItem[] }> = ({ todos }) => (
  <ul aria-label={t("chatProgressPlan")} className="flex flex-col gap-0.5">
    {todos.map((todo, i) => {
      const done = todo.status === "completed";
      const now = todo.status === "in_progress";
      const Icon = done ? SquareCheck : Square;
      return (
        <li
          key={`${i}-${todo.content}`}
          data-todo-status={todo.status}
          className="flex min-w-0 items-start gap-1.5"
        >
          <Icon
            aria-hidden
            className={cn(
              "mt-[0.25em] size-3 shrink-0",
              now ? "text-foreground" : "text-[var(--color-text-dim)]",
            )}
          />
          <span className="sr-only">{t(TODO_STATUS_KEY[todo.status])}: </span>
          <bdi
            className={cn(
              "min-w-0",
              done && "text-[var(--color-text-dim)] line-through",
              now && "font-medium text-foreground",
              !done && !now && "text-[var(--color-text-dim)]",
            )}
          >
            {todo.content}
          </bdi>
        </li>
      );
    })}
  </ul>
);

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

const ClaudeSpinner: FC = () => {
  const [still] = useState(prefersReducedMotion);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (still) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 120);
    return () => window.clearInterval(id);
  }, [still]);
  return (
    <span
      aria-hidden
      className="inline-block w-[1em] shrink-0 text-center text-[var(--color-accent)]"
    >
      {still ? MARK.star : spinnerFrame(tick)}
    </span>
  );
};

function useElapsed(startedAtMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return Math.max(0, now - startedAtMs);
}

// The one live line while a reply runs, as Claude Code draws it: the star,
// what it is doing, how long it has been going, and the plan under it.
export const TurnStatusLine: FC<{
  label: string;
  startedAt: string | undefined;
  todos: TodoItem[] | null;
  waiting?: boolean;
}> = ({ label, startedAt, todos, waiting = false }) => {
  const [mountedAt] = useState(() => Date.now());
  const parsed = startedAt ? Date.parse(startedAt) : Number.NaN;
  const elapsed = useElapsed(Number.isFinite(parsed) ? parsed : mountedAt);
  return (
    <div
      role="status"
      data-testid="turn-status"
      className="mt-1.5 flex flex-col gap-1 text-[12px]"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        {waiting ? (
          <span
            aria-hidden
            className="inline-block w-[1em] shrink-0 text-center text-[var(--color-accent)]"
          >
            {MARK.star}
          </span>
        ) : (
          <ClaudeSpinner />
        )}
        <bdi
          className={cn(
            "truncate text-foreground",
            !waiting && "ui-text-shimmer",
          )}
        >
          {label}
        </bdi>
        {!waiting && (
          <bdi
            aria-hidden
            className="shrink-0 text-[var(--color-text-dim)] tabular-nums"
          >
            {formatElapsed(elapsed)}
          </bdi>
        )}
      </div>
      {todos && (
        <div className="flex min-w-0 gap-1.5 ps-[0.35em]">
          <span
            aria-hidden
            className="shrink-0 font-mono text-[var(--color-text-dim)] opacity-60"
          >
            {MARK.result}
          </span>
          <TodoList todos={todos} />
        </div>
      )}
    </div>
  );
};

// Left under a finished reply: Claude Code's "✻ Worked for 1m 12s".
export const WorkedFor: FC<{ durationMs: number }> = ({ durationMs }) => (
  <span
    data-testid="worked-for"
    className="flex items-center gap-1 text-caption text-[var(--color-text-dim)]"
  >
    <span aria-hidden>{MARK.star}</span>
    <bdi>
      {t("chatProgressWorkedFor", { duration: formatElapsed(durationMs) })}
    </bdi>
  </span>
);
