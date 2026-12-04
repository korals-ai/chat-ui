import type { ApiClient, ApiError } from "@/auth/apiClient";
import { dropRefusedSelection, getActiveTenantId } from "@/auth/activeTenant";
import type { MeResponse } from "@/auth/types";
import { logger } from "@/lib/log";

const log = logger("appOpenPrewarm");

// `/api/me` is the verdict on the page's tenant: a 403 or 400 while one is
// selected means the user is not a member of it (or it is not a tenant id).
export async function fetchMe(api: ApiClient): Promise<MeResponse | null> {
  try {
    return await api.get<MeResponse>("/api/me");
  } catch (e) {
    const status = (e as ApiError).status;
    if (status === 409) return null;
    if ((status === 403 || status === 400) && getActiveTenantId() !== null)
      dropRefusedSelection();
    throw e;
  }
}

let appOpenPrewarmFired = false;

// The app wakes its workspace once per page load, as soon as `/api/me` names
// the tenant (the dispatcher's trigger `app_open`). `/api/me` itself wakes
// nothing, so a client that only asks who it is (the CLI before a sandbox
// call) starts no workspace. Advisory: a refusal or a network error is
// logged, never retried, and nothing waits on it.
export function prewarmOnAppOpen(
  me: MeResponse | null,
  prewarm: (trigger: "app_open") => Promise<{ outcome: string }>,
): void {
  if (appOpenPrewarmFired || me?.company == null) return;
  appOpenPrewarmFired = true;
  prewarm("app_open").then(
    (r) => log.info("prewarm trigger=app_open outcome=%s", r.outcome),
    (err) => log.warn("prewarm failed (advisory, not retried): %s", err),
  );
}
