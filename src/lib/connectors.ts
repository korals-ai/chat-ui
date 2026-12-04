import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import { t, type MessageKey } from "@/i18n";
import { apiBaseUrl, ui } from "@/lib/runtimeConfig";

type ConnectorFieldType = "text" | "url" | "email" | "password" | "checkbox";

export interface ConnectorField {
  key: string;
  label: string;
  type: ConnectorFieldType;
  required: boolean;
  secret?: boolean;
  placeholder?: string | null;
  help?: string | null;
}

export function isWriteOnlyField(f: ConnectorField): boolean {
  return f.secret === true || f.type === "password";
}

export interface ConnectorFormSpec {
  name: string;
  title: string;
  fields: ConnectorField[];
  setup_instructions: string;
  usage_hint: string;
  auth: "form" | "oauth";
  oauth_provider?: string | null;
}

export interface ConnectorPublicState {
  enabled: boolean;
  [key: string]: unknown;
}

export interface ConnectorStateOut {
  name: string;
  state: ConnectorPublicState;
}

interface MyConnectorsResponse {
  connectors: Record<string, ConnectorPublicState>;
}

// An install may offer only some connectors (`ui.connectors` in
// /config.json); anything else is a list of names, and a missing or malformed
// value offers the whole catalog.
export function offeredConnectors(
  specs: ConnectorFormSpec[],
  allow: unknown = ui().connectors,
): ConnectorFormSpec[] {
  if (!Array.isArray(allow)) return specs;
  return specs.filter((s) => allow.includes(s.name));
}

export function useConnectorCatalog(): UseQueryResult<ConnectorFormSpec[]> {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery({
    queryKey: ["connectors", "catalog"],
    queryFn: () => api.get<ConnectorFormSpec[]>("/api/connectors"),
    select: (specs) => offeredConnectors(specs),
    enabled: auth.isAuthenticated,
    staleTime: Infinity,
  });
}

export function useMyConnectors(): UseQueryResult<
  Record<string, ConnectorPublicState>
> {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery({
    queryKey: MY_CONNECTORS_KEY,
    queryFn: async () =>
      (await api.get<MyConnectorsResponse>("/api/me/connectors")).connectors,
    enabled: auth.isAuthenticated,
  });
}

export const MY_CONNECTORS_KEY = ["connectors", "me"] as const;

export interface TenantConnectorItem {
  connector: string;
  target_key: string;
  target_title: string;
  owner_name: string;
  enabled: boolean;
  granted_account?: string | null;
}

interface TenantConnectorsResponse {
  connectors: TenantConnectorItem[];
}

export const TENANT_CONNECTORS_KEY = (tenantId: string) =>
  ["connectors", "tenant", tenantId] as const;

export function useTenantConnectors(
  tenantId: string,
): UseQueryResult<TenantConnectorItem[]> {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery({
    queryKey: TENANT_CONNECTORS_KEY(tenantId),
    queryFn: async () =>
      (
        await api.get<TenantConnectorsResponse>(
          `/api/tenants/${tenantId}/connectors`,
        )
      ).connectors,
    enabled: auth.isAuthenticated && tenantId.length > 0,
  });
}

export interface ResolvedConnectorItem {
  connector: string;
  target_key: string;
  target_title: string;
  level: string;
  shadowed: string[];
  config: Record<string, unknown>;
}

interface ResolvedConnectorsResponse {
  connectors: ResolvedConnectorItem[];
}

export const RESOLVED_CONNECTORS_KEY = ["connectors", "resolved"] as const;

export function useResolvedConnectors(): UseQueryResult<
  ResolvedConnectorItem[]
> {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery({
    queryKey: RESOLVED_CONNECTORS_KEY,
    queryFn: async () =>
      (await api.get<ResolvedConnectorsResponse>("/api/me/connectors/resolved"))
        .connectors,
    enabled: auth.isAuthenticated,
  });
}

interface OAuthStartOut {
  authorize_url: string;
}

const ZOHO_DC_DOMAIN_LABELS: { value: string; label: MessageKey }[] = [
  { value: "com", label: "chatZohoRegionUs" },
  { value: "eu", label: "chatZohoRegionEu" },
  { value: "in", label: "chatZohoRegionIn" },
  { value: "com.cn", label: "chatZohoRegionCn" },
  { value: "com.au", label: "chatZohoRegionAu" },
  { value: "jp", label: "chatZohoRegionJp" },
  { value: "ca", label: "chatZohoRegionCa" },
];

export function zohoDcDomains(): { value: string; label: string }[] {
  return ZOHO_DC_DOMAIN_LABELS.map((d) => ({
    value: d.value,
    label: t(d.label),
  }));
}
export const ZOHO_DEFAULT_DC_DOMAIN = "com";

export function useConnectorOAuth(
  name: string,
  onDone: (ok: boolean, error?: ApiError) => void,
): { start: (dcDomain?: string, door?: string) => void; pending: boolean } {
  const api = useApiClient();
  const [pending, setPending] = useState(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanupRef.current?.(), []);

  const start = useCallback(
    (dcDomain?: string, door: string = `/api/me/connectors/${name}`) => {
      setPending(true);
      const start = `${door}/oauth/start`;
      const path = dcDomain
        ? `${start}?dc_domain=${encodeURIComponent(dcDomain)}`
        : start;
      api
        .post<OAuthStartOut>(path, {})
        .then(({ authorize_url }) => {
          const popup = window.open(
            authorize_url,
            "connector-oauth",
            "popup,width=520,height=680",
          );
          const finish = (ok: boolean) => {
            cleanupRef.current?.();
            setPending(false);
            onDoneRef.current(ok);
          };
          const onMessage = (e: MessageEvent) => {
            const base = apiBaseUrl();
            const expected = base
              ? new URL(base).origin
              : window.location.origin;
            if (e.origin !== expected) return;
            const d = e.data as
              | { type?: string; name?: string; ok?: boolean }
              | undefined;
            if (d?.type === "connector-oauth" && d.name === name) {
              finish(Boolean(d.ok));
            }
          };
          window.addEventListener("message", onMessage);
          const timer = window.setInterval(() => {
            if (!popup || popup.closed) {
              cleanupRef.current?.();
              setPending(false);
            }
          }, 1000);
          cleanupRef.current = () => {
            window.removeEventListener("message", onMessage);
            window.clearInterval(timer);
            cleanupRef.current = null;
          };
        })
        .catch((err: ApiError) => {
          setPending(false);
          onDoneRef.current(false, err);
        });
    },
    [api, name],
  );

  return { start, pending };
}

export function buildConnectBody(
  spec: ConnectorFormSpec,
  values: Record<string, string | boolean>,
): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const f of spec.fields) {
    const v = values[f.key];
    if (f.type === "checkbox") {
      body[f.key] = Boolean(v);
    } else if (isWriteOnlyField(f)) {
      body[f.key] = String(v ?? "");
    } else {
      const s = String(v ?? "").trim();
      body[f.key] = s === "" ? (f.required ? "" : null) : s;
    }
  }
  return body;
}
