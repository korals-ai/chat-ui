import { useRef, useState } from "react";
import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import {
  ExternalLink,
  Globe,
  Lock,
  Maximize2,
  PanelRight,
  RotateCw,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { t, uiDir } from "@/i18n";
import { appHref, openAppInViewer, type ViewedApp } from "@/lib/appEmbed";
import { useApp } from "@/lib/apps";
import { useInlineAppLive } from "@/lib/inlineAppLive";
import { shownAppPath, shownAppSlug } from "@/lib/showApp";
import { useIsMobile } from "@/lib/useIsMobile";
import { cn } from "@/lib/utils";
import { AppFrame } from "@/pages/Workspace/viewers/AppFrame";

const ICON_BUTTON = "h-8 w-8 pointer-coarse:size-[44px]";

// The app the agent showed (show_app), live in the message stream at the path
// it named: a bounded frame under a header that always names the app's host,
// with "Open beside the chat" (the viewer) and "Open in a new tab". On a phone
// the card stays a short preview the thread scrolls past, so a scroll never
// lands in the app: the whole card is one button that opens the full-screen
// viewer (which has reload and new tab), and its fade says so. A card runs
// its frame only while it is on screen or about to be (inlineAppLive);
// otherwise it keeps its size and names the host.
function ShowAppCard({
  id,
  slug,
  path,
}: {
  id: string;
  slug: string;
  path: string;
}) {
  const app = useApp(slug);
  const mobile = useIsMobile();
  const card = useRef<HTMLDivElement>(null);
  const [reloads, setReloads] = useState(0);
  const [noFramePass, setNoFramePass] = useState(false);

  const data = app.data;
  const viewed: ViewedApp | null = data
    ? {
        slug: data.slug,
        host: data.host,
        url: data.url,
        access: data.access,
        path,
      }
    : null;
  const serving =
    data !== undefined && data.desired_state === "running" && data.ready;
  const live = useInlineAppLive(id, card, viewed !== null && serving);

  return (
    <div
      ref={card}
      role="group"
      aria-label={t("appsInlineLabel", { slug })}
      data-testid="inline-app"
      className="relative my-2 flex flex-col overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[13px]"
    >
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-[var(--color-border)] ps-3 pe-1 text-xs pointer-coarse:h-12">
        {data?.access === "public" ? (
          <Globe
            className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-dim)]"
            aria-hidden
          />
        ) : (
          <Lock
            className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-dim)]"
            aria-hidden
          />
        )}
        <span
          dir="ltr"
          data-testid="inline-app-host"
          className="min-w-0 truncate font-mono text-[var(--color-text)]"
        >
          {data?.host ?? slug}
        </span>
        {viewed && serving && mobile && (
          <Maximize2
            data-testid="inline-app-expand-icon"
            className="ms-auto me-2 h-3.5 w-3.5 shrink-0 text-[var(--color-text-dim)]"
            aria-hidden
          />
        )}
        {viewed && serving && !mobile && (
          <span className="ms-auto flex shrink-0 items-center gap-0.5">
            {live && (
              <Button
                variant="ghost"
                size="icon"
                className={ICON_BUTTON}
                aria-label={t("appsViewerReload")}
                title={t("appsViewerReload")}
                onClick={() => setReloads((n) => n + 1)}
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className={ICON_BUTTON}
              aria-label={t("appsInlineBeside")}
              title={t("appsInlineBeside")}
              data-testid="inline-app-beside"
              onClick={() => openAppInViewer(viewed)}
            >
              <PanelRight className="ui-flip-rtl h-3.5 w-3.5" aria-hidden />
            </Button>
            <Button asChild variant="ghost" size="icon" className={ICON_BUTTON}>
              <a
                href={appHref(viewed)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("appsViewerNewTab")}
                title={t("appsViewerNewTab")}
                data-testid="inline-app-new-tab"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            </Button>
          </span>
        )}
      </div>
      {app.error?.status === 404 ? (
        <InlineNote>{t("appsInlineGone")}</InlineNote>
      ) : !viewed ? (
        <InlineNote>{t("appsPassOpening")}</InlineNote>
      ) : !serving ? (
        <InlineNote>{t("appsInlineNotServing")}</InlineNote>
      ) : (
        <div
          data-testid="inline-app-body"
          className={cn(
            "relative",
            mobile ? "h-[200px]" : "h-[min(60dvh,440px)]",
          )}
        >
          {live ? (
            <AppFrame
              app={viewed}
              reloadSignal={reloads}
              noFramePass={noFramePass}
              setNoFramePass={setNoFramePass}
              frameTestId="inline-app-frame"
              frameClassName={mobile ? "pointer-events-none" : undefined}
            />
          ) : (
            <div
              aria-hidden
              data-testid="inline-app-placeholder"
              className="absolute inset-0 flex items-center justify-center px-3"
            >
              <span
                dir="ltr"
                className="min-w-0 truncate font-mono text-xs text-[var(--color-text-dim)]"
              >
                {viewed.host}
              </span>
            </div>
          )}
        </div>
      )}
      {mobile && viewed && serving && (
        <button
          type="button"
          data-testid="inline-app-expand"
          aria-label={t("appsInlineExpand", { host: viewed.host })}
          className="group absolute inset-0 flex flex-col justify-end rounded-lg bg-transparent outline-none transition-colors duration-(--duration-press) focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-inset hover:bg-[var(--color-text)]/[0.03] active:bg-[var(--color-text)]/5"
          onClick={() => openAppInViewer(viewed)}
        >
          <span
            aria-hidden
            className="flex h-24 items-end justify-center bg-linear-to-t from-[var(--color-surface)] from-40% to-transparent pb-3"
          >
            <span
              dir={uiDir()}
              className="ui-press flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text)] group-active:scale-[0.97]"
            >
              <Maximize2 className="h-3.5 w-3.5 shrink-0" />
              {t("appsInlineTapToOpen")}
            </span>
          </span>
        </button>
      )}
    </div>
  );
}

function InlineNote({ children }: { children: string }) {
  return (
    <p
      dir="auto"
      role="status"
      className="px-3 py-2 text-[var(--color-text-dim)]"
    >
      {children}
    </p>
  );
}

export const ShowAppToolUI: ToolCallMessagePartComponent = (part) => {
  if (part.isError === true || part.result === undefined) return null;
  const slug = shownAppSlug(part.args);
  const path = shownAppPath(part.args);
  return slug === null || path === null ? null : (
    <ShowAppCard id={part.toolCallId} slug={slug} path={path} />
  );
};
