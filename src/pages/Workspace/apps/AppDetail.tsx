import { useId, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronRight, Globe, Lock, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/Collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { t } from "@/i18n";
import { appUrlHref } from "@/lib/appEmbed";
import { useApp, useAppReleases, type App, type Release } from "@/lib/apps";
import { formatExactTime, formatRelativeTime } from "@/lib/scheduleFormat";
import { cn } from "@/lib/utils";
import { useNow } from "@/lib/useNow";

import {
  AppActions,
  ChangeFeedback,
  CopyAddressButton,
  DeleteAppDialog,
  TOUCH_BUTTON_CLASS,
} from "./AppActions";
import {
  AccessBadge,
  FailureReason,
  OpenHereButton,
  StateChip,
} from "./AppBits";
import {
  appStatus,
  appStatusLabel,
  formatCount,
  releaseKindLabel,
  useReleaseAuthor,
} from "./appLabels";
import { AppAddresses } from "./AppAddresses";
import { formatAppSize, scoreSize } from "./appSize";
import { useAppChange, type AppChange } from "./useAppChange";

function localZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function AppDetail({
  slug,
  onBack,
  onAskAssistant,
}: {
  slug: string;
  onBack: () => void;
  onAskAssistant: (text: string) => void;
}) {
  const app = useApp(slug);
  let body;
  if (app.isPending)
    body = (
      <p className="text-[13px] text-[var(--color-text-dim)]">
        {t("appsLoading")}
      </p>
    );
  else if (app.isError && app.error.status === 404)
    body = <p className="text-[13px]">{t("appsNotFound")}</p>;
  else if (app.isError)
    body = (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="text-[13px] text-[var(--color-destructive)]">
          {t("appsLoadFailed")}
        </p>
        <Button
          variant="outline"
          size="sm"
          className={TOUCH_BUTTON_CLASS}
          onClick={() => app.refetch()}
        >
          {t("retry")}
        </Button>
      </div>
    );
  else
    body = (
      <AppDetailBody
        app={app.data}
        onDeleted={onBack}
        onAskAssistant={onAskAssistant}
      />
    );
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-4">
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "-ms-2 self-start text-[var(--color-text-dim)]",
          TOUCH_BUTTON_CLASS,
        )}
        onClick={onBack}
      >
        <ArrowLeft className="ui-flip-rtl h-4 w-4" aria-hidden />
        {t("appsAll")}
      </Button>
      {body}
    </div>
  );
}

// The release whose pod answers at the address now, or null when nothing does.
function servingRelease(app: App): number | null {
  if (app.desired_state !== "running") return null;
  return app.ready ? app.current_release : app.observed_release;
}

function AppDetailBody({
  app,
  onDeleted,
  onAskAssistant,
}: {
  app: App;
  onDeleted: () => void;
  onAskAssistant: (text: string) => void;
}) {
  const change = useAppChange(app);
  const releases = useAppReleases(app.slug);
  const zone = localZone();
  const live = app.desired_state !== "deleted";
  return (
    <>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="min-w-0">
            <h1
              dir="ltr"
              translate="no"
              className="wrap-break-word text-start text-xl font-bold text-[var(--color-text)]"
            >
              {app.slug}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <StateChip app={app} />
              <AccessBadge access={app.access} />
            </div>
          </div>
          {live && (
            <div className="flex items-center gap-1">
              <OpenHereButton app={app} primary />
              <AppActions
                app={app}
                change={change}
                onAskAssistant={onAskAssistant}
                withDelete={false}
              />
            </div>
          )}
        </div>
        <FailureReason app={app} onAskAssistant={onAskAssistant} />
        <ChangeFeedback change={change} />
      </header>

      <Section title={t("appsOverview")}>
        <Overview app={app} releases={releases.data ?? []} zone={zone} />
      </Section>

      {live && (
        <Section title={t("settingsAddrAppTitle")}>
          <AppAddresses appId={app.id} />
        </Section>
      )}

      <Section title={t("appsReleases")}>
        <ReleaseHistory app={app} change={change} zone={zone} />
      </Section>

      {live && (
        <Section title={t("appsDangerZone")}>
          <DangerZone app={app} change={change} onDeleted={onDeleted} />
        </Section>
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2">
      <h2
        id={titleId}
        className="text-[13px] font-bold text-[var(--color-text)]"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function Overview({
  app,
  releases,
  zone,
}: {
  app: App;
  releases: Release[];
  zone: string;
}) {
  const author = useReleaseAuthor();
  const now = useNow(60_000);
  const current = releases.find((r) => r.n === app.current_release);
  const size = current ? scoreSize(current.score) : null;
  const newest = releases[0];
  const AccessIcon = app.access === "private" ? Lock : Globe;
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-[13px] sm:grid-cols-[max-content_minmax(0,1fr)] sm:gap-y-2.5">
      <Field label={t("appsAddress")}>
        <span className="flex min-w-0 items-center gap-1">
          <a
            href={appUrlHref(app)}
            dir="ltr"
            translate="no"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="app-url"
            className="min-w-0 break-all text-[var(--color-accent)] hover:underline"
          >
            {app.url}
          </a>
          <CopyAddressButton
            app={app}
            className="pointer-coarse:size-[44px] sm:hidden"
          />
        </span>
      </Field>
      <Field label={t("appsAccess")}>
        <span className="inline-flex items-center gap-1.5">
          <AccessIcon
            className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-dim)]"
            aria-hidden
          />
          <bdi>
            {app.access === "private"
              ? t("appsPrivateHint")
              : t("appsPublicHint")}
          </bdi>
        </span>
      </Field>
      {size && (
        <Field label={t("appsSize")}>
          <bdi data-testid="app-size">{formatAppSize(size)}</bdi>
        </Field>
      )}
      <Field label={t("appsCreated")}>
        {formatExactTime(app.created_at, zone)}
      </Field>
      <Field label={t("appsUpdated")}>
        <time
          dateTime={app.updated_at}
          title={formatExactTime(app.updated_at, zone)}
        >
          {formatRelativeTime(app.updated_at, now)}
        </time>
      </Field>
      {newest && (
        <Field label={t("appsLastChangedBy")}>
          <bdi data-testid="app-last-author">{author(newest)}</bdi>
        </Field>
      )}
    </dl>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="pt-2 text-[12px] text-[var(--color-text-dim)] first:pt-0 sm:pt-0 sm:text-[13px]">
        {label}
      </dt>
      <dd className="min-w-0 ui-layout-side">{children}</dd>
    </>
  );
}

function canRollBackTo(app: App, release: Release): boolean {
  return (
    (release.kind === "deploy" || release.kind === "rollback") &&
    release.n !== app.current_release &&
    app.desired_state !== "deleted"
  );
}

function ReleaseHistory({
  app,
  change,
  zone,
}: {
  app: App;
  change: AppChange;
  zone: string;
}) {
  const releases = useAppReleases(app.slug);
  const author = useReleaseAuthor();
  const now = useNow(60_000);
  const [rollBackTo, setRollBackTo] = useState<number | null>(null);
  if (releases.isPending)
    return (
      <p className="text-[13px] text-[var(--color-text-dim)]">
        {t("appsLoadingReleases")}
      </p>
    );
  if (releases.isError)
    return (
      <div role="alert" className="flex items-center gap-2 text-[13px]">
        <span className="text-[var(--color-destructive)]">
          {t("appsReleasesFailed")}
        </span>
        <Button
          variant="outline"
          size="sm"
          className={TOUCH_BUTTON_CLASS}
          onClick={() => releases.refetch()}
        >
          {t("retry")}
        </Button>
      </div>
    );
  if (releases.data.length === 0)
    return (
      <p className="text-[13px] text-[var(--color-text-dim)]">
        {t("appsNoReleases")}
      </p>
    );
  const serving = servingRelease(app);
  return (
    <>
      <ol className="flex flex-col rounded-lg border border-[var(--color-border)]">
        {releases.data.map((release) => (
          <ReleaseEntry
            key={release.n}
            app={app}
            release={release}
            serving={release.n === serving}
            when={
              <time
                dateTime={release.created_at}
                title={formatExactTime(release.created_at, zone)}
              >
                {formatRelativeTime(release.created_at, now)}
              </time>
            }
            by={author(release)}
            rollBack={
              canRollBackTo(app, release) ? (
                <Button
                  variant="outline"
                  size="sm"
                  className={TOUCH_BUTTON_CLASS}
                  disabled={change.pending}
                  aria-label={t("appsRollBackTo", {
                    n: formatCount(release.n),
                  })}
                  onClick={() => setRollBackTo(release.n)}
                >
                  {t("appsRollBack")}
                </Button>
              ) : null
            }
          />
        ))}
      </ol>
      <Dialog
        open={rollBackTo !== null}
        onOpenChange={(open) => !open && setRollBackTo(null)}
      >
        {rollBackTo !== null && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {t("appsRollBackConfirm", { n: formatCount(rollBackTo) })}
              </DialogTitle>
              <DialogDescription>
                {t("appsRollBackHint", {
                  n: formatCount(rollBackTo),
                  next: formatCount(app.current_release + 1),
                })}
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                className={TOUCH_BUTTON_CLASS}
                onClick={() => setRollBackTo(null)}
              >
                {t("shellCancel")}
              </Button>
              <Button
                size="sm"
                className={TOUCH_BUTTON_CLASS}
                disabled={change.pending}
                onClick={() => {
                  change.run({ kind: "rollback", to_release: rollBackTo });
                  setRollBackTo(null);
                }}
              >
                {t("appsRollBack")}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

// A deploy or roll back changes the code and gets a full entry with its
// digest and Score file behind a disclosure; access, stop and start are
// quieter one-line entries.
function ReleaseEntry({
  app,
  release,
  serving,
  when,
  by,
  rollBack,
}: {
  app: App;
  release: Release;
  serving: boolean;
  when: ReactNode;
  by: string;
  rollBack: ReactNode;
}) {
  const code = release.kind === "deploy" || release.kind === "rollback";
  const current = release.n === app.current_release;
  const status = appStatus(app);
  const pending =
    current &&
    !serving &&
    status.kind !== "stopped" &&
    status.kind !== "paused" &&
    status.kind !== "deleted";
  const marker = serving ? (
    <span
      data-testid="app-release-serving"
      dir="auto"
      className="inline-flex items-center gap-1 rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-caption font-medium text-[var(--color-success)]"
    >
      <span
        aria-hidden
        className="h-1.5 w-1.5 rounded-full bg-[var(--color-success)]"
      />
      {t("appsServing")}
    </span>
  ) : pending ? (
    <span
      className={cn(
        "text-caption font-medium",
        status.kind === "failed" || status.kind === "failing"
          ? "text-[var(--color-destructive)]"
          : "text-[var(--color-text-dim)]",
      )}
    >
      <bdi>
        {status.kind === "failed" || status.kind === "failing"
          ? t("appsFailed")
          : appStatusLabel(status)}
      </bdi>
    </span>
  ) : null;
  const meta = (
    <>
      <span className="whitespace-nowrap">{when}</span>
      <bdi className="min-w-0">{by}</bdi>
    </>
  );
  if (!code)
    return (
      <li
        data-testid="app-release"
        className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-b [unicode-bidi:normal] border-[var(--color-border)] px-3 py-2 text-[12px] text-[var(--color-text-dim)] last:border-b-0"
      >
        <span className="tabular-nums">
          {t("appsReleaseN", { n: formatCount(release.n) })}
        </span>
        <bdi className="text-[var(--color-text)]">
          {releaseKindLabel(release)}
        </bdi>
        {marker}
        {meta}
      </li>
    );
  return (
    <li
      data-testid="app-release"
      className="flex flex-col gap-1 border-b border-[var(--color-border)] px-3 py-2.5 [unicode-bidi:normal] last:border-b-0"
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
            <span className="font-medium tabular-nums">
              {t("appsReleaseN", { n: formatCount(release.n) })}
            </span>
            <bdi className="text-[var(--color-text-dim)]">
              {releaseKindLabel(release)}
            </bdi>
            {marker}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 text-[12px] text-[var(--color-text-dim)]">
            {meta}
          </div>
        </div>
        {rollBack}
      </div>
      <Collapsible>
        <CollapsibleTrigger className="group inline-flex items-center gap-1 rounded text-[12px] text-[var(--color-text-dim)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] pointer-coarse:min-h-[44px]">
          <ChevronRight
            className="ui-flip-rtl h-3.5 w-3.5 transition-transform duration-150 motion-reduce:transition-none group-data-[state=open]:rotate-90"
            aria-hidden
          />
          {t("appsReleaseDetails")}
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-1.5 flex flex-col gap-2 text-[12px]">
          <div className="flex flex-col gap-0.5">
            <span className="text-[var(--color-text-dim)]">
              {t("appsImage")}
            </span>
            <code
              dir="ltr"
              translate="no"
              data-testid="app-release-digest"
              title={release.image_digest}
              className="break-all text-start font-mono text-[12px]"
            >
              {release.image_digest}
            </code>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[var(--color-text-dim)]">
              {t("appsScoreFile")}
            </span>
            <pre
              dir="ltr"
              translate="no"
              className="max-h-64 overflow-auto rounded-md bg-[var(--color-surface-2)] p-2.5 text-start font-mono text-[12px] leading-[1.6]"
            >
              {JSON.stringify(release.score, null, 2)}
            </pre>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

function DangerZone({
  app,
  change,
  onDeleted,
}: {
  app: App;
  change: AppChange;
  onDeleted: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-[var(--color-border)] px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="ui-layout-side text-[13px] font-medium">
          {t("appsDeleteTitle")}
        </p>
        <p className="ui-layout-side text-[12px] text-[var(--color-text-dim)]">
          {t("appsDeleteHint")}
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        className={cn(
          "shrink-0 text-[var(--color-destructive)]",
          TOUCH_BUTTON_CLASS,
        )}
        disabled={change.pending}
        onClick={() => setConfirmOpen(true)}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
        {t("appsDelete")}
      </Button>
      <DeleteAppDialog
        app={app}
        change={change}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onDeleted={onDeleted}
      />
    </div>
  );
}
