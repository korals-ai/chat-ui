import { useQuery } from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";

import { useApiClient } from "@/auth/apiClient";
import { intlLocale, t, type MessageKey } from "@/i18n";
import { appFailed, type App, type Release, type ReleaseVia } from "@/lib/apps";
import { resolveSharers } from "@/lib/sharePrompt";
import type { CompanyMember } from "@/types";

const MEMBERS_KEY = ["company-members"];

// What an app does now, partitioned as the agent's list_apps says it:
// stopped, paused for credit, serving, failed or
// starting, each with what serves meanwhile (an earlier release, or nothing).
type AppStatus =
  | { kind: "live" }
  | { kind: "starting"; since: string }
  | { kind: "updating"; n: number }
  | { kind: "failing"; serving: number; n: number }
  | { kind: "failed"; n: number }
  | { kind: "stopped" }
  | { kind: "paused" }
  | { kind: "deleted" };

export type AppTone = "good" | "busy" | "calm" | "bad" | "idle";

export function appStatus(app: App): AppStatus {
  if (app.desired_state === "stopped") return { kind: "stopped" };
  if (app.desired_state === "deleted") return { kind: "deleted" };
  if (app.pause_reason === "no_credit") return { kind: "paused" };
  if (app.ready) return { kind: "live" };
  const serving =
    app.observed_release !== null &&
    app.observed_release !== app.current_release
      ? app.observed_release
      : null;
  if (appFailed(app))
    return serving === null
      ? { kind: "failed", n: app.current_release }
      : { kind: "failing", serving, n: app.current_release };
  return serving === null
    ? { kind: "starting", since: app.updated_at }
    : { kind: "updating", n: app.current_release };
}

export function appStatusTone(status: AppStatus): AppTone {
  switch (status.kind) {
    case "live":
      return "good";
    case "starting":
    case "updating":
      return "busy";
    case "failing":
      return "calm";
    case "failed":
      return "bad";
    case "stopped":
    case "paused":
    case "deleted":
      return "idle";
  }
}

export function formatCount(n: number): string {
  return new Intl.NumberFormat(intlLocale(), { useGrouping: false }).format(n);
}

// "12 s", "3 min", "2 h": how long a release has been starting.
export function formatElapsed(fromIso: string, now: Date): string {
  const seconds = Math.max(
    0,
    Math.round((now.getTime() - new Date(fromIso).getTime()) / 1000),
  );
  const [value, unit] =
    seconds < 60
      ? [seconds, "second"]
      : seconds < 3600
        ? [Math.floor(seconds / 60), "minute"]
        : [Math.floor(seconds / 3600), "hour"];
  return new Intl.NumberFormat(intlLocale(), {
    style: "unit",
    unit,
    unitDisplay: "short",
  }).format(value);
}

export function appStatusLabel(status: AppStatus): string {
  switch (status.kind) {
    case "live":
      return t("appsLive");
    case "starting":
      return t("appsStarting");
    case "updating":
      return t("appsUpdating", { n: formatCount(status.n) });
    case "failing":
      return t("appsReleaseFailed", {
        serving: formatCount(status.serving),
        n: formatCount(status.n),
      });
    case "failed":
      return t("appsFailed");
    case "stopped":
      return t("appsStateStopped");
    case "paused":
      return t("appsPausedNoCredit");
    case "deleted":
      return t("appsStateDeleted");
  }
}

export function releaseKindLabel(release: Release): string {
  switch (release.kind) {
    case "deploy":
      return t("appsKindDeploy");
    case "rollback":
      return release.from_release === null
        ? t("appsKindRollbackPlain")
        : t("appsKindRollback", { n: formatCount(release.from_release) });
    case "access":
      return release.access === "public"
        ? t("appsKindAccessPublic")
        : t("appsKindAccessPrivate");
    case "stop":
      return t("appsKindStop");
    case "start":
      return t("appsKindStart");
    case "delete":
      return t("appsKindDelete");
  }
}

const VIA_LABELS: Record<ReleaseVia, MessageKey> = {
  agent: "appsViaAgent",
  cli: "appsViaCli",
  ui: "appsViaUi",
  platform: "appsViaPlatform",
};

export function useReleaseAuthor(): (release: Release) => string {
  const auth = useAuth();
  const api = useApiClient();
  const { data: members = [] } = useQuery({
    queryKey: MEMBERS_KEY,
    queryFn: () => api.get<CompanyMember[]>("/api/tenants/members"),
    enabled: auth.isAuthenticated,
  });
  return (release) => {
    const via = t(VIA_LABELS[release.created_via]);
    if (release.created_by === null) return via;
    const name =
      resolveSharers([release.created_by], members)[0]?.name ??
      t("appsTeammate");
    return t("appsByVia", { name, via });
  };
}
