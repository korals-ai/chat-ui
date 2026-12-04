import { useState } from "react";
import { Globe, Lock, MessageSquarePlus, PanelRight } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import { openAppInViewer } from "@/lib/appEmbed";
import type { App, AppAccess } from "@/lib/apps";
import { cn } from "@/lib/utils";
import { useNow } from "@/lib/useNow";

import { fixAppRequest } from "./appAssistantRequest";
import {
  appStatus,
  appStatusLabel,
  appStatusTone,
  formatElapsed,
  type AppTone,
} from "./appLabels";

const CHIP_CLASS =
  "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-caption";

export function AccessBadge({ access }: { access: AppAccess }) {
  const Icon = access === "private" ? Lock : Globe;
  return (
    <span
      data-testid="app-access"
      className={cn(
        CHIP_CLASS,
        "bg-[var(--color-surface-2)] text-[var(--color-text-dim)]",
      )}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {access === "private" ? t("appsPrivate") : t("appsPublic")}
    </span>
  );
}

// The access as an icon in a row; the word is read out and shows on the
// detail page, so its meaning never depends on hover.
export function AccessIcon({ access }: { access: AppAccess }) {
  const Icon = access === "private" ? Lock : Globe;
  const label = access === "private" ? t("appsPrivate") : t("appsPublic");
  return (
    <span
      data-testid="app-access"
      title={label}
      className="relative inline-flex shrink-0 items-center text-[var(--color-text-dim)]"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

const TONE_TEXT: Record<AppTone, string> = {
  good: "text-[var(--color-success)]",
  busy: "text-[var(--color-text)]",
  calm: "text-[var(--color-text)]",
  bad: "text-[var(--color-destructive)]",
  idle: "text-[var(--color-text-dim)]",
};

const TONE_DOT: Record<AppTone, string> = {
  good: "bg-[var(--color-success)]",
  busy: "border border-[var(--color-text-dim)] bg-transparent",
  calm: "bg-[var(--color-success)]",
  bad: "bg-[var(--color-destructive)]",
  idle: "bg-[var(--color-text-muted)]",
};

function StartingElapsed({ since }: { since: string }) {
  const now = useNow(1000);
  return (
    <span className="tabular-nums text-[var(--color-text-dim)]">
      {formatElapsed(since, now)}
    </span>
  );
}

// One vocabulary for the list, the detail page and the agent's list_apps.
export function StateChip({ app }: { app: App }) {
  const status = appStatus(app);
  const tone = appStatusTone(status);
  return (
    <span
      data-testid="app-state"
      dir="auto"
      className={cn(
        CHIP_CLASS,
        "bg-[var(--color-surface-2)] font-medium",
        TONE_TEXT[tone],
      )}
    >
      <span
        aria-hidden
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", TONE_DOT[tone])}
      />
      <span>{appStatusLabel(status)}</span>
      {status.kind === "starting" && <StartingElapsed since={status.since} />}
    </span>
  );
}

const LOG_PREVIEW_LINES = 3;

// Why the current release doesn't run: the operator's reason on its first
// line, a crashing app's last log lines after it (line breaks kept), and the
// way out, a chat that starts with all of it.
export function FailureReason({
  app,
  onAskAssistant,
}: {
  app: App;
  onAskAssistant: (text: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const status = appStatus(app);
  if (status.kind !== "failed" && status.kind !== "failing") return null;
  const report = app.ready_message ?? app.ready_reason ?? "";
  const lineBreak = report.indexOf("\n");
  const summary = lineBreak === -1 ? report : report.slice(0, lineBreak);
  const log = lineBreak === -1 ? "" : report.slice(lineBreak + 1);
  const logLines = log ? log.split("\n").length : 0;
  const clamped = !expanded && logLines > LOG_PREVIEW_LINES;
  return (
    <div
      data-testid="app-failure"
      className="relative z-10 mt-2 flex flex-col gap-2 rounded-md bg-[var(--color-surface-2)] px-3 py-2.5"
    >
      {summary && (
        <p
          dir="auto"
          className="wrap-break-word text-sm text-[var(--color-text)]"
        >
          {summary}
        </p>
      )}
      {log && (
        <pre
          dir="ltr"
          translate="no"
          data-testid="app-failure-log"
          className={cn(
            "overflow-x-auto whitespace-pre-wrap wrap-break-word text-start font-mono text-[12px] leading-[1.6] text-[var(--color-text-dim)]",
            clamped && "line-clamp-3",
          )}
        >
          {log}
        </pre>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="bg-[var(--color-background)] pointer-coarse:h-[44px]"
          onClick={() => onAskAssistant(fixAppRequest(app))}
        >
          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden />
          {t("appsFixWithAssistant")}
        </Button>
        {logLines > LOG_PREVIEW_LINES && (
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={expanded}
            className="text-[var(--color-text-dim)] pointer-coarse:h-[44px]"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? t("appsShowLess") : t("appsShowAll")}
          </Button>
        )}
      </div>
    </div>
  );
}

const OPEN_HERE_LINK_CLASS =
  "inline-flex items-center gap-1 text-[var(--color-accent)] hover:underline pointer-coarse:min-h-[44px]";
const OPEN_HERE_PRIMARY_CLASS =
  "relative z-10 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-[var(--color-accent)] px-3 text-sm font-medium text-[var(--color-accent-foreground)] transition-colors hover:bg-[var(--color-accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-offset-1 active:opacity-90 pointer-coarse:h-[44px] pointer-coarse:px-4";

// Opens the app in the viewer beside the chat (full screen on a phone, the
// chat a sheet over it).
// `primary` is the Apps view's main action; the deploy card keeps a link.
export function OpenHereButton({
  app,
  primary = false,
}: {
  app: App;
  primary?: boolean;
}) {
  if (app.desired_state !== "running") return null;
  return (
    <button
      type="button"
      data-testid="app-open-here"
      className={primary ? OPEN_HERE_PRIMARY_CLASS : OPEN_HERE_LINK_CLASS}
      onClick={() =>
        openAppInViewer({
          slug: app.slug,
          host: app.host,
          url: app.url,
          access: app.access,
          path: "/",
        })
      }
    >
      <PanelRight className="ui-flip-rtl h-3.5 w-3.5" aria-hidden />
      {t("appsOpenHere")}
    </button>
  );
}
