import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { CheckCircle2 } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { t } from "@/i18n";
import { appUrlHref } from "@/lib/appEmbed";
import { useApp, useAppReleases } from "@/lib/apps";
import {
  deployedAppSlug,
  deployedDigest,
  deployedRelease,
} from "@/lib/deployApp";
import { AccessBadge, OpenHereButton } from "@/pages/Workspace/apps/AppBits";
import { writeNav } from "@/pages/Workspace/navParams";

function DeployAppCard({
  slug,
  digest,
}: {
  slug: string;
  digest: string | null;
}) {
  const app = useApp(slug);
  const releases = useAppReleases(slug);
  const release = deployedRelease(releases.data ?? [], digest);
  const [searchParams, setSearchParams] = useSearchParams();
  const openInApps = () =>
    setSearchParams(
      writeNav(searchParams, {
        view: "apps",
        appSlug: slug,
        scheduleId: null,
        chatId: null,
      }),
    );
  return (
    <div
      role="group"
      aria-label={t("chatAppPublishedLabel")}
      className="my-2 flex flex-col gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-[13px]"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <CheckCircle2
          className="h-4 w-4 text-[var(--color-success)]"
          aria-hidden
        />
        <span className="font-medium">{t("chatAppPublished")}</span>
        <span dir="ltr" className="font-mono">
          {slug}
        </span>
        {app.data && <AccessBadge access={app.data.access} />}
        {release && (
          <span
            data-testid="deployed-release"
            className="text-[12px] tabular-nums text-[var(--color-text-dim)]"
          >
            {t("appsReleaseN", { n: release.n })}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {app.data && <OpenHereButton app={app.data} />}
        {app.data && (
          <a
            href={appUrlHref(app.data)}
            dir="ltr"
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 break-all text-[var(--color-accent)] hover:underline"
          >
            {app.data.url}
          </a>
        )}
        <button
          type="button"
          className="inline-flex items-center text-[var(--color-accent)] hover:underline pointer-coarse:min-h-[44px]"
          onClick={openInApps}
        >
          {t("chatAppView")}
        </button>
      </div>
    </div>
  );
}

export const DeployAppToolUI: ToolCallMessagePartComponent = (part) => {
  if (part.isError === true || part.result === undefined) return null;
  const slug = deployedAppSlug(part.args);
  return slug === null ? null : (
    <DeployAppCard slug={slug} digest={deployedDigest(part.args)} />
  );
};
