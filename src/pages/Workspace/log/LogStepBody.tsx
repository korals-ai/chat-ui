import type { ReactNode } from "react";
import { Check, X } from "lucide-react";

import { t } from "@/i18n";
import type { LogStep } from "@/lib/logSteps";
import { openFileInViewer } from "@/lib/openFileBus";
import { parseToolName } from "@/lib/toolName";
import { useNow } from "@/lib/useNow";

const OUTPUT_CAP_CHARS = 20_000;
const REMOVED_LINE_MARK = "−";
const ADDED_LINE_MARK = "+";

function capped(text: string): string {
  return text.length > OUTPUT_CAP_CHARS
    ? `${text.slice(0, OUTPUT_CAP_CHARS)}\n… ${t("logOutputCut")}`
    : text;
}

function str(input: Record<string, unknown>, key: string): string | null {
  const value = input[key];
  return typeof value === "string" ? value : null;
}

function shown(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

function elapsedSeconds(sentAt: string | null, now: Date): number | null {
  if (!sentAt) return null;
  const started = Date.parse(sentAt);
  if (Number.isNaN(started)) return null;
  return Math.max(0, Math.round((now.getTime() - started) / 1000));
}

export function StepMark({ step }: { step: LogStep }) {
  if (step.state === "done")
    return (
      <Check
        aria-label={t("logStepDone")}
        className="size-3.5 text-green-600"
      />
    );
  if (step.state === "failed")
    return (
      <X aria-label={t("logStepFailed")} className="size-3.5 text-red-600" />
    );
  if (step.state === "stopped")
    return (
      <span className="text-caption text-[var(--color-text-dim)]">
        {t("logStepStopped")}
      </span>
    );
  return (
    <span
      aria-label={t("logStepRunning")}
      className="size-2 animate-pulse rounded-full bg-green-500"
    />
  );
}

export function RunningTimer({ sentAt }: { sentAt: string | null }) {
  const now = useNow(1000);
  const seconds = elapsedSeconds(sentAt, now);
  return seconds === null ? null : (
    <span className="tabular-nums text-[var(--color-text-dim)]">
      {t("logSeconds", { n: seconds })}
    </span>
  );
}

function Output({ text }: { text: string }) {
  return (
    <pre className="max-h-[50vh] overflow-auto whitespace-pre-wrap break-words">
      {capped(text)}
    </pre>
  );
}

function DiffBlock({ before, after }: { before: string; after: string }) {
  return (
    <div className="font-mono text-xs leading-relaxed">
      {before !== "" &&
        before.split("\n").map((line, i) => (
          <div
            key={`-${i}`}
            className="whitespace-pre-wrap break-words bg-red-500/10 px-3 text-red-700 dark:text-red-300"
          >
            {REMOVED_LINE_MARK} {line}
          </div>
        ))}
      {after.split("\n").map((line, i) => (
        <div
          key={`+${i}`}
          className="whitespace-pre-wrap break-words bg-green-500/10 px-3 text-green-800 dark:text-green-300"
        >
          {ADDED_LINE_MARK} {line}
        </div>
      ))}
    </div>
  );
}

function TerminalBody({ step }: { step: LogStep }) {
  return (
    <div
      data-testid="log-terminal"
      dir="ltr"
      className="rounded-md bg-[#0d1117] px-3 py-2 font-mono text-xs leading-relaxed text-[#c9d1d9]"
    >
      {step.output !== null ? (
        <Output text={step.output} />
      ) : step.state === "running" ? (
        <div>
          <span className="me-1 inline-block w-2 animate-pulse bg-[#c9d1d9]">
            &nbsp;
          </span>
          <span className="opacity-70">{t("logOutputWhenDone")}</span>
        </div>
      ) : null}
    </div>
  );
}

function editorChange(step: LogStep): ReactNode {
  const input = step.input;
  if (step.toolName === "Edit")
    return (
      <DiffBlock
        before={str(input, "old_string") ?? ""}
        after={str(input, "new_string") ?? ""}
      />
    );
  if (step.toolName === "MultiEdit" && Array.isArray(input.edits))
    return (input.edits as Array<Record<string, unknown>>).map((edit, i) => (
      <div key={i} className="border-b border-[var(--color-border)] py-1">
        <DiffBlock
          before={str(edit, "old_string") ?? ""}
          after={str(edit, "new_string") ?? ""}
        />
      </div>
    ));
  if (step.toolName === "Write")
    return <DiffBlock before="" after={capped(str(input, "content") ?? "")} />;
  return step.output !== null ? (
    <div className="px-3 font-mono text-xs leading-relaxed">
      <Output text={step.output} />
    </div>
  ) : null;
}

function EditorBody({ step }: { step: LogStep }) {
  return (
    <div data-testid="log-editor" dir="ltr" className="flex flex-col gap-1">
      {step.path !== null && (
        <div className="flex items-center gap-2 px-3 text-xs">
          <span className="min-w-0 flex-1 truncate text-[var(--color-text-dim)]">
            {step.path}
          </span>
          <button
            type="button"
            onClick={() => openFileInViewer(step.path!)}
            className="rounded-md px-2 py-0.5 text-[var(--color-accent)] hover:bg-[var(--color-surface-2)]"
          >
            {t("logOpenFile")}
          </button>
        </div>
      )}
      <div className="max-h-[50vh] overflow-auto">{editorChange(step)}</div>
    </div>
  );
}

function BrowserBody({
  step,
  onWatchLive,
}: {
  step: LogStep;
  onWatchLive: (() => void) | null;
}) {
  const url = str(step.input, "url");
  return (
    <div data-testid="log-browser" className="flex flex-col gap-2 text-xs">
      {url !== null && (
        <div
          dir="ltr"
          className="truncate rounded-full bg-[var(--color-surface-2)] px-3 py-1.5 text-[var(--color-text-dim)]"
        >
          {url}
        </div>
      )}
      {onWatchLive && (
        <button
          type="button"
          onClick={onWatchLive}
          className="self-start rounded-md bg-[var(--color-accent)] px-3 py-1.5 font-medium text-white"
        >
          {t("openBrowser")}
        </button>
      )}
      {step.output !== null && (
        <div className="font-mono text-[var(--color-text-dim)]">
          <Output text={step.output} />
        </div>
      )}
    </div>
  );
}

function SearchBody({ step }: { step: LogStep }) {
  const query =
    str(step.input, "pattern") ??
    str(step.input, "query") ??
    str(step.input, "url");
  return (
    <div data-testid="log-search" className="flex flex-col gap-2 text-xs">
      {query !== null && (
        <div
          dir="auto"
          className="rounded-md bg-[var(--color-surface-2)] px-3 py-1.5 font-mono"
        >
          {query}
        </div>
      )}
      {step.output !== null && (
        <div className="font-mono text-[var(--color-text-dim)]">
          <Output text={step.output} />
        </div>
      )}
    </div>
  );
}

function toolTitle(toolName: string): string {
  const parsed = parseToolName(toolName);
  if (parsed === null) return toolName;
  return `${parsed.server} · ${parsed.tool.replace(/_/g, " ")}`;
}

function ToolBody({ step }: { step: LogStep }) {
  const entries = Object.entries(step.input);
  return (
    <div data-testid="log-tool" className="flex flex-col gap-2 text-xs">
      <div dir="ltr" className="font-medium">
        {toolTitle(step.toolName)}
      </div>
      {entries.length > 0 && (
        <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-3 gap-y-1">
          {entries.map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="truncate text-[var(--color-text-dim)]">{key}</dt>
              <dd dir="auto" className="break-words">
                {shown(value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {step.output !== null && (
        <div className="rounded-md bg-[var(--color-surface-2)] p-2 font-mono">
          <Output text={step.output} />
        </div>
      )}
    </div>
  );
}

/** What an opened log row shows under its title. */
export function LogStepBody({
  step,
  onWatchLive,
}: {
  step: LogStep;
  /** Opens the live co-browse view; null when the chat has no browser. */
  onWatchLive: (() => void) | null;
}) {
  switch (step.kind) {
    case "terminal":
      return <TerminalBody step={step} />;
    case "editor":
      return <EditorBody step={step} />;
    case "browser":
      return <BrowserBody step={step} onWatchLive={onWatchLive} />;
    case "search":
      return <SearchBody step={step} />;
    case "tool":
      return <ToolBody step={step} />;
  }
}
