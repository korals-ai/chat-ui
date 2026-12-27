import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import { webAddress } from "@/lib/basePath";

export type AppAccess = "private" | "public";
type AppDesiredState = "running" | "stopped" | "deleted";
type ReleaseKind =
  | "deploy"
  | "rollback"
  | "access"
  | "stop"
  | "start"
  | "delete";
export type ReleaseVia = "agent" | "cli" | "ui" | "platform";

export interface App {
  id: string;
  slug: string;
  host: string;
  url: string;
  access: AppAccess;
  desired_state: AppDesiredState;
  // "no_credit": a running app paused while its team is out of credit; it
  // starts again by itself once credit is added. Absent from an identity
  // older than the field.
  pause_reason?: "no_credit" | null;
  current_release: number;
  image_digest: string;
  mcp_path: string | null;
  observed_release: number | null;
  ready: boolean;
  ready_reason: string | null;
  ready_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface Release {
  n: number;
  seq: number;
  kind: ReleaseKind;
  image_digest: string;
  access: AppAccess;
  host: string;
  desired_state: AppDesiredState;
  score: unknown;
  from_release: number | null;
  created_by: string | null;
  created_via: ReleaseVia;
  created_at: string;
}

export type ReleaseChange =
  | { kind: "rollback"; to_release?: number }
  | { kind: "access"; access: AppAccess }
  | { kind: "stop" | "start" | "delete" };

type ReleaseRequest = ReleaseChange & { expect_release: number };

interface PassTicket {
  ticket: string;
  callback_url: string;
}

const APPS_KEY = ["apps"] as const;
const appKey = (slug: string) => ["apps", slug] as const;
const releasesKey = (slug: string) => ["apps", slug, "releases"] as const;

export const APP_SLUG = /^[a-z][a-z0-9-]{1,20}[a-z0-9]$/;
export const IMAGE_DIGEST = /^sha256:[a-f0-9]{64}$/;

// The operator's ready reasons that mean the desired release failed; any other
// reason while not ready (Starting) means it is still coming up.
const FAILURE_REASONS = new Set([
  "PodFailed",
  "OverCeiling",
  "InvalidWorkload",
]);

const APP_POLL_MS = 5000;

export function appFailed(app: App): boolean {
  return (
    app.desired_state === "running" &&
    !app.ready &&
    app.ready_reason !== null &&
    FAILURE_REASONS.has(app.ready_reason)
  );
}

export function appSettling(app: App): boolean {
  return (
    app.desired_state === "running" &&
    (!app.ready || app.observed_release !== app.current_release)
  );
}

function appPath(slug: string, rest = ""): string {
  return `/api/me/apps/${encodeURIComponent(slug)}${rest}`;
}

export function useApps(): UseQueryResult<App[], ApiError> {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery<App[], ApiError>({
    queryKey: APPS_KEY,
    queryFn: async () => (await api.get<{ apps: App[] }>("/api/me/apps")).apps,
    enabled: auth.isAuthenticated,
    refetchInterval: (query) =>
      query.state.data?.some(appSettling) ? APP_POLL_MS : false,
  });
}

export function useApp(slug: string): UseQueryResult<App, ApiError> {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery<App, ApiError>({
    queryKey: appKey(slug),
    queryFn: () => api.get<App>(appPath(slug)),
    enabled: auth.isAuthenticated,
    refetchInterval: (query) =>
      query.state.data && appSettling(query.state.data) ? APP_POLL_MS : false,
    retry: (count, error) => error.status !== 404 && count < 2,
  });
}

export function useAppReleases(
  slug: string,
): UseQueryResult<Release[], ApiError> {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery<Release[], ApiError>({
    queryKey: releasesKey(slug),
    queryFn: async () =>
      (await api.get<{ releases: Release[] }>(appPath(slug, "/releases")))
        .releases,
    enabled: auth.isAuthenticated,
  });
}

export function useReleaseMutation(slug: string) {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation<Release, ApiError, ReleaseRequest>({
    mutationFn: (body) => api.post<Release>(appPath(slug, "/releases"), body),
    onSettled: () => queryClient.invalidateQueries({ queryKey: APPS_KEY }),
  });
}

export function usePassTicket() {
  const api = useApiClient();
  return useMutation<PassTicket, ApiError, string>({
    mutationFn: (host) =>
      api.post<PassTicket>("/api/me/apps/pass-ticket", { host }),
  });
}

// A ticket that opens the app inside this page's frame: identity checks the
// request's Origin against the provider's web origins and sets the pass
// SameSite=None; Partitioned.
export function useEmbedTicket() {
  const api = useApiClient();
  return useMutation<PassTicket, ApiError, string>({
    mutationFn: (host) =>
      api.post<PassTicket>("/api/me/apps/pass-ticket", { host, embed: true }),
  });
}

export function safeReturnPath(raw: string | null): string {
  if (raw === null || !raw.startsWith("/")) return "/";
  if (raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  if (raw.startsWith("/.well-known/app-pass/")) return "/";
  return raw;
}

// The ticket's callback with web=<this web app's address> before return: the
// callback goes on through the host's start with it, so a browser that
// dropped the pass (a frame in Safari before 26.2) is sent back to this
// address's /app-pass, not the provider's main address.
export function passCallbackHref(
  callbackUrl: string,
  ret: string,
  web: string = webAddress(),
): string {
  return `${callbackUrl}&web=${encodeURIComponent(web)}&return=${encodeURIComponent(safeReturnPath(ret))}`;
}

export function callbackFitsHost(callbackUrl: string, host: string): boolean {
  try {
    const url = new URL(callbackUrl);
    return url.protocol === "https:" && url.host === host.toLowerCase();
  } catch {
    return false;
  }
}
