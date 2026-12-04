import { AppWindow, MessageSquarePlus } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import { useApps, type App } from "@/lib/apps";
import { formatExactTime, formatRelativeTime } from "@/lib/scheduleFormat";
import { useNow } from "@/lib/useNow";

import { AppActions, ChangeFeedback } from "./AppActions";
import {
  AccessIcon,
  FailureReason,
  OpenHereButton,
  StateChip,
} from "./AppBits";
import { AppDetail } from "./AppDetail";
import { appStatus } from "./appLabels";
import { useAppChange } from "./useAppChange";

export function AppsPage({
  appSlug,
  onOpenApp,
  onAskAssistant,
}: {
  appSlug: string | null;
  onOpenApp: (slug: string | null) => void;
  onAskAssistant: (text: string) => void;
}) {
  if (appSlug !== null)
    return (
      <div
        className="h-full overflow-y-auto overscroll-contain"
        data-testid="apps-page"
      >
        <AppDetail
          slug={appSlug}
          onBack={() => onOpenApp(null)}
          onAskAssistant={onAskAssistant}
        />
      </div>
    );
  return (
    <div
      className="h-full overflow-y-auto overscroll-contain"
      data-testid="apps-page"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-4">
        <header>
          <h1 className="text-xl font-bold text-[var(--color-text)]">
            {t("apps")}
          </h1>
          <p className="mt-1 ui-layout-side text-[13px] text-[var(--color-text-dim)]">
            {t("appsIntro")}
          </p>
        </header>
        <AppList onOpenApp={onOpenApp} onAskAssistant={onAskAssistant} />
      </div>
    </div>
  );
}

function AppList({
  onOpenApp,
  onAskAssistant,
}: {
  onOpenApp: (slug: string) => void;
  onAskAssistant: (text: string) => void;
}) {
  const apps = useApps();
  const now = useNow(60_000);
  if (apps.isPending)
    return (
      <p className="py-6 text-[13px] text-[var(--color-text-dim)]">
        {t("appsLoading")}
      </p>
    );
  if (apps.isError)
    return (
      <div role="alert" className="flex flex-col items-start gap-2 py-6">
        <p className="text-[13px] text-[var(--color-destructive)]">
          {t("appsLoadFailed")}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="pointer-coarse:h-[44px]"
          onClick={() => apps.refetch()}
        >
          {t("retry")}
        </Button>
      </div>
    );
  if (apps.data.length === 0)
    return (
      <div
        data-testid="apps-empty"
        className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-[var(--color-border)] px-6 py-12 text-center"
      >
        <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-surface-2)]">
          <AppWindow
            className="h-5 w-5 text-[var(--color-text-dim)]"
            aria-hidden
          />
        </span>
        <h2 className="text-[14px] font-medium">{t("appsEmptyTitle")}</h2>
        <p className="max-w-sm text-center text-[13px] text-[var(--color-text-dim)]">
          {t("appsEmptyHint")}
        </p>
        <Button
          size="sm"
          className="mt-2 pointer-coarse:h-[44px]"
          onClick={() => onAskAssistant(t("appsBuildRequest"))}
        >
          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden />
          {t("appsAskAssistant")}
        </Button>
      </div>
    );
  return (
    <ul
      className="flex flex-col overflow-hidden rounded-lg border border-[var(--color-border)]"
      aria-label={t("appsList")}
    >
      {apps.data.map((app) => (
        <AppRow
          key={app.id}
          app={app}
          now={now}
          onOpen={() => onOpenApp(app.slug)}
          onAskAssistant={onAskAssistant}
        />
      ))}
    </ul>
  );
}

// On a phone: the name and its actions on the first line, the state and age
// on the second. The whole row opens the detail; its buttons sit above that.
function AppRow({
  app,
  now,
  onOpen,
  onAskAssistant,
}: {
  app: App;
  now: Date;
  onOpen: () => void;
  onAskAssistant: (text: string) => void;
}) {
  const change = useAppChange(app);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <li
      data-testid="app-row"
      className="relative grid [unicode-bidi:normal] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-[var(--color-border)] px-4 py-3 transition-colors last:border-b-0 hover:bg-[var(--color-surface)] active:bg-[var(--color-surface)]"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <button
          type="button"
          dir="ltr"
          translate="no"
          onClick={onOpen}
          className="min-w-0 truncate text-start text-[14px] font-medium text-[var(--color-text)] outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[var(--color-ring)] pointer-coarse:min-h-[44px]"
        >
          {app.slug}
        </button>
        <AccessIcon access={app.access} />
      </div>
      <div className="flex items-center gap-1 sm:row-span-2">
        <OpenHereButton app={app} primary />
        <AppActions
          app={app}
          change={change}
          onAskAssistant={onAskAssistant}
          withDelete
        />
      </div>
      <div className="col-span-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[var(--color-text-dim)] sm:col-span-1">
        <StateChip app={app} />
        {appStatus(app).kind !== "starting" && (
          <time
            dateTime={app.updated_at}
            title={formatExactTime(app.updated_at, zone)}
            className="relative"
          >
            <bdi>
              {t("appsUpdatedAgo", {
                when: formatRelativeTime(app.updated_at, now),
              })}
            </bdi>
          </time>
        )}
      </div>
      <div className="col-span-2 empty:hidden">
        <FailureReason app={app} onAskAssistant={onAskAssistant} />
        <ChangeFeedback change={change} />
      </div>
    </li>
  );
}
