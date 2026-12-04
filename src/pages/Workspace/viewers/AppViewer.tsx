import { useState } from "react";
import { ExternalLink, Globe, Lock, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import { appHref, type ViewedApp } from "@/lib/appEmbed";

import { AppFrame } from "./AppFrame";

const TOUCH = "pointer-coarse:size-[44px]";

// A tenant app inside the chat's viewer: its own host in a sandboxed frame
// (AppFrame), under a header that always names the host, so an app drawing a
// sign-in form cannot pass for the platform.
export default function AppViewer({ app }: { app: ViewedApp }) {
  const [reloads, setReloads] = useState(0);
  const [noFramePass, setNoFramePass] = useState(false);
  return (
    <div className="flex h-full flex-col bg-[var(--color-background)]">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-[var(--color-border)] px-3 text-xs pointer-coarse:h-12">
        {app.access === "private" ? (
          <Lock
            className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-dim)]"
            aria-hidden
          />
        ) : (
          <Globe
            className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-dim)]"
            aria-hidden
          />
        )}
        <span
          dir="ltr"
          data-testid="app-viewer-host"
          className="min-w-0 truncate font-mono text-[var(--color-text)]"
        >
          {app.host}
        </span>
        <span
          dir="auto"
          className="hidden shrink-0 text-[var(--color-text-dim)] sm:inline"
        >
          {t("appsViewerTeamsApp")}
        </span>
        <span className="ms-auto flex shrink-0 items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className={`h-8 w-8 ${TOUCH}`}
            aria-label={t("appsViewerReload")}
            title={t("appsViewerReload")}
            onClick={() => setReloads((n) => n + 1)}
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden />
          </Button>
          <Button
            asChild
            variant="ghost"
            size="icon"
            className={`h-8 w-8 ${TOUCH}`}
          >
            <a
              href={appHref(app)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("appsViewerNewTab")}
              title={t("appsViewerNewTab")}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>
          </Button>
        </span>
      </div>
      <div className="relative min-h-0 flex-1">
        <AppFrame
          app={app}
          reloadSignal={reloads}
          noFramePass={noFramePass}
          setNoFramePass={setNoFramePass}
          frameTestId="app-viewer-frame"
        />
      </div>
    </div>
  );
}
