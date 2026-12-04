import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ChevronDown,
  Globe,
  Logs,
  PencilLine,
  Search,
  SquareTerminal,
  Wrench,
} from "lucide-react";

import { useWatchedChatSession } from "@/hooks/useWatchedChatSession";
import { t } from "@/i18n";
import {
  logSteps,
  stepTitle,
  type LogKind,
  type LogStep,
} from "@/lib/logSteps";
import type { TimelineItem } from "@/lib/chatSessionPool";
import { cn } from "@/lib/utils";

import { LogStepBody, RunningTimer, StepMark } from "./LogStepBody";

const NO_TIMELINE: readonly TimelineItem[] = [];
const AT_BOTTOM_PX = 8;

const KIND_ICON: Record<LogKind, ReactNode> = {
  terminal: <SquareTerminal />,
  editor: <PencilLine />,
  browser: <Globe />,
  search: <Search />,
  tool: <Wrench />,
};

function summary(steps: readonly LogStep[]): string {
  if (steps.length === 0) return "";
  const failed = steps.filter((s) => s.state === "failed").length;
  return failed === 0
    ? t("logSteps", { n: steps.length })
    : t("logStepsFailed", { n: steps.length, failed });
}

function LogRow({
  step,
  open,
  onToggle,
  onWatchBrowser,
}: {
  step: LogStep;
  open: boolean;
  onToggle: () => void;
  onWatchBrowser: (() => void) | null;
}) {
  const title = stepTitle(step);
  const isCommand = step.kind === "terminal" && title !== step.label;
  return (
    <li
      data-testid="log-step"
      data-kind={step.kind}
      className={cn(
        "rounded-lg",
        step.state === "failed" && "bg-red-500/5",
        open && "bg-[var(--color-surface-2)]",
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-xs text-[var(--color-text)] hover:bg-[var(--color-surface-2)] [&_svg]:size-3.5 [&_svg]:shrink-0"
      >
        <span className="text-[var(--color-text-dim)]">
          {KIND_ICON[step.kind]}
        </span>
        <span
          dir={isCommand ? "ltr" : "auto"}
          className={cn("min-w-0 flex-1 truncate", isCommand && "font-mono")}
        >
          {title}
        </span>
        {step.state === "running" && <RunningTimer sentAt={step.sentAt} />}
        <StepMark step={step} />
        <ChevronDown
          aria-hidden
          className={cn(
            "text-[var(--color-text-dim)] transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open && (
        <div data-testid="log-step-body" className="px-2.5 pb-2.5 ps-9">
          <LogStepBody step={step} onWatchLive={onWatchBrowser} />
        </div>
      )}
    </li>
  );
}

/**
 * The log: the chat's tool calls as one list, oldest first, each row opening
 * to its command and output, change, address or query. Read-only; built from
 * the events the chat already holds, so it adds no request.
 */
export function LogPanel({
  chatId,
  onWatchBrowser,
}: {
  chatId: string;
  /** Opens the live co-browse view; null when the browser is not live. */
  onWatchBrowser: (() => void) | null;
}) {
  const session = useWatchedChatSession(chatId);
  const running = (session?.status ?? "idle") !== "idle";
  const timeline = session?.timeline ?? NO_TIMELINE;
  const steps = useMemo(() => logSteps(timeline, running), [timeline, running]);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  // A new step scrolls into view only while the reader is at the bottom; a
  // reader on an older step is never pulled away from it.
  const list = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const trackBottom = () => {
    const el = list.current;
    if (!el) return;
    atBottom.current =
      el.scrollHeight - el.scrollTop - el.clientHeight <= AT_BOTTOM_PX;
  };
  useEffect(() => {
    const el = list.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [steps.length]);

  return (
    <div
      data-testid="log-panel"
      className="flex h-full flex-col bg-[var(--color-surface)]"
    >
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-[var(--color-border)] px-3 text-xs text-[var(--color-text-dim)] [&_svg]:size-3.5">
        <Logs aria-hidden />
        <span className="font-medium">{t("log")}</span>
        <span data-testid="log-summary" className="min-w-0 flex-1 truncate">
          {summary(steps)}
        </span>
        {running && (
          <span
            data-testid="log-running"
            aria-label={t("logStepRunning")}
            className="size-2 animate-pulse rounded-full bg-green-500"
          />
        )}
      </div>
      <div
        ref={list}
        onScroll={trackBottom}
        className="min-h-0 flex-1 overflow-auto overscroll-contain p-2"
      >
        {steps.length === 0 ? (
          <p
            data-testid="log-empty"
            className="px-4 py-10 text-center text-xs leading-relaxed text-[var(--color-text-dim)]"
          >
            {t("logNothingYet")}
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {steps.map((step) => (
              <LogRow
                key={step.id}
                step={step}
                open={open[step.id] === true}
                onToggle={() =>
                  setOpen((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                }
                onWatchBrowser={onWatchBrowser}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
