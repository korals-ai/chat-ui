// The tenant admins' read of their workspace's health: the dispatcher's
// GET /api/workspace/health. The wire types are the dispatcher's OpenAPI
// document's (src/api/generated/dispatcher.ts).
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";

import { answer, createApiClient } from "@/api/client";
import type { components, paths } from "@/api/generated/dispatcher";
import { getActiveTenantId } from "@/auth/activeTenant";
import { freshAccessToken } from "@/auth/freshToken";

/** One in-place restart of the workspace, which ended every open chat. */
export type WorkspaceRestart = components["schemas"]["WorkspaceRestart"];

/** The workspace's last restart, for a tenant admin; null for anyone else,
 * while it loads, when there was none, and when the route cannot answer (a
 * dispatcher older than the route answers 404). The route only reads: asking
 * wakes no workspace. Nobody but an admin asks at all. */
export function useLastWorkspaceRestart(
  isAdmin: boolean,
): WorkspaceRestart | null {
  const token = freshAccessToken(useAuth());
  const client = useMemo(
    () =>
      createApiClient<paths>({
        basePath: "",
        headers: () => {
          const h: Record<string, string> = {};
          if (token) h.Authorization = `Bearer ${token}`;
          const tenantId = getActiveTenantId();
          if (tenantId) h["X-Tenant-Id"] = tenantId;
          return h;
        },
      }),
    [token],
  );
  const health = useQuery({
    queryKey: ["workspace-health"],
    queryFn: () => answer(client.GET("/api/workspace/health")),
    enabled: isAdmin && token !== null,
    // A refusal is final for this page: nothing is retried and nothing is
    // shown for it.
    retry: false,
  });
  return health.data?.last_restart ?? null;
}
