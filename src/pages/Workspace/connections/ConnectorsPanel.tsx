import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/Collapsible";
import { t, type MessageKey } from "@/i18n";
import { cn } from "@/lib/utils";
import ConnectorForm from "@/pages/Settings/ConnectorForm";
import { useApiClient, type ApiError } from "@/auth/apiClient";
import {
  MY_CONNECTORS_KEY,
  RESOLVED_CONNECTORS_KEY,
  TENANT_CONNECTORS_KEY,
  useConnectorCatalog,
  useConnectorOAuth,
  useMyConnectors,
  useResolvedConnectors,
  useTenantConnectors,
  type ConnectorFormSpec,
  type ConnectorPublicState,
  type ConnectorStateOut,
  type ResolvedConnectorItem,
} from "@/lib/connectors";

function scopeBadgeLabel(level: string): string {
  if (level === "user") return t("settingsConnectorScopeYours");
  if (level === "tenant") return t("settingsConnectorScopeTenant");
  if (level === "provider") return t("settingsConnectorScopeProvider");
  if (level === "platform") return t("settingsConnectorScopePlatform");
  return level.charAt(0).toUpperCase() + level.slice(1);
}

function grantedAccount(item: ResolvedConnectorItem): string | null {
  const account = item.config["granted_account"];
  return typeof account === "string" && account !== "" ? account : null;
}

const SHARED_LEVELS: Record<
  string,
  { label: MessageKey; using: MessageKey; usingAs: MessageKey }
> = {
  tenant: {
    label: "settingsConnectorTeamConnection",
    using: "settingsConnectorUsingTeam",
    usingAs: "settingsConnectorUsingTeamAs",
  },
  provider: {
    label: "settingsConnectorProviderConnection",
    using: "settingsConnectorUsingProvider",
    usingAs: "settingsConnectorUsingProviderAs",
  },
  platform: {
    label: "settingsConnectorPlatformConnection",
    using: "settingsConnectorUsingPlatform",
    usingAs: "settingsConnectorUsingPlatformAs",
  },
};

function scopeNote(item: ResolvedConnectorItem): string | null {
  if (item.level === "user" && item.shadowed.includes("tenant")) {
    return t("settingsConnectorUsingPersonal");
  }
  const shared = SHARED_LEVELS[item.level];
  if (shared) {
    const account = grantedAccount(item);
    return account ? t(shared.usingAs, { account }) : t(shared.using);
  }
  return null;
}

function statusLabel(
  state: ConnectorPublicState | undefined,
  resolved: ResolvedConnectorItem | undefined,
): string {
  if (!state?.enabled) {
    const shared = resolved && SHARED_LEVELS[resolved.level];
    return shared ? t(shared.label) : t("settingsConnectorNotConnected");
  }
  if (typeof state.write_enabled === "boolean") {
    return t(
      state.write_enabled
        ? "settingsConnectorConnectedReadWrite"
        : "settingsConnectorConnectedReadOnly",
    );
  }
  return t("settingsConnectorConnected");
}

interface ConnectorCardProps {
  spec: ConnectorFormSpec;
  requested: boolean;
  state: ConnectorPublicState | undefined;
  resolved: ResolvedConnectorItem | undefined;
  tenantShared: boolean;
  isAdmin: boolean;
  tenantId: string;
  tenantName: string;
}

function ConnectorCard({
  spec,
  requested,
  state,
  resolved,
  tenantShared,
  isAdmin,
  tenantId,
  tenantName,
}: ConnectorCardProps) {
  const api = useApiClient();
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [oauthError, setOAuthError] = useState<ApiError | null>(null);
  const [clearSecretsSignal, setClearSecretsSignal] = useState(0);
  const connected = state?.enabled ?? false;

  const invalidateMine = () =>
    void qc.invalidateQueries({ queryKey: MY_CONNECTORS_KEY });
  const invalidateResolved = () =>
    void qc.invalidateQueries({ queryKey: RESOLVED_CONNECTORS_KEY });
  const invalidateTenant = () =>
    void qc.invalidateQueries({ queryKey: TENANT_CONNECTORS_KEY(tenantId) });

  const connect = useMutation<
    ConnectorStateOut,
    ApiError,
    { body: Record<string, unknown>; forTenant: boolean }
  >({
    mutationFn: ({ body, forTenant }) =>
      forTenant
        ? api.post<ConnectorStateOut>(
            `/api/tenants/${tenantId}/connectors/${spec.name}`,
            body,
          )
        : api.post<ConnectorStateOut>(`/api/me/connectors/${spec.name}`, body),
    onSuccess: (_data, { forTenant }) => {
      setNotice(
        t(
          forTenant
            ? "settingsConnectorTenantAppliesNotice"
            : "settingsConnectorAppliesNotice",
        ),
      );
      setClearSecretsSignal((n) => n + 1);
      invalidateResolved();
      if (forTenant) invalidateTenant();
      else invalidateMine();
    },
  });

  const disconnect = useMutation<ConnectorStateOut, ApiError>({
    mutationFn: () =>
      api.del<ConnectorStateOut>(`/api/me/connectors/${spec.name}`),
    onSuccess: () => {
      setNotice(t("settingsConnectorAppliesNotice"));
      invalidateMine();
      invalidateResolved();
    },
  });

  const oauthForTenant = useRef(false);
  const oauth = useConnectorOAuth(spec.name, (ok, error) => {
    setNotice(
      ok
        ? t(
            oauthForTenant.current
              ? "settingsConnectorTenantAppliesNotice"
              : "settingsConnectorAppliesNotice",
          )
        : null,
    );
    setOAuthError(ok ? null : (error ?? null));
    if (ok) {
      invalidateMine();
      invalidateResolved();
      if (oauthForTenant.current) invalidateTenant();
    }
  });

  const busy = connect.isPending || disconnect.isPending;
  const [open, setOpen] = useState(requested);
  const [wasRequested, setWasRequested] = useState(requested);
  if (requested !== wasRequested) {
    setWasRequested(requested);
    if (requested) setOpen(true);
  }
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (requested) cardRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [requested]);

  return (
    <Collapsible
      ref={cardRef}
      open={open}
      onOpenChange={setOpen}
      data-testid={`connector-card-${spec.name}`}
      className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      <CollapsibleTrigger
        className="flex w-full items-start justify-between gap-3 p-4 text-start"
        aria-label={t(
          open ? "settingsConnectorCollapse" : "settingsConnectorExpand",
          { name: spec.title },
        )}
      >
        <div className="flex min-w-0 items-start gap-2">
          <ChevronRight
            className={cn(
              "ui-flip-rtl mt-0.5 h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform",
              open && "ui-turned",
            )}
            aria-hidden
          />
          <div className="min-w-0">
            <h3 className="text-sm font-medium">{spec.title}</h3>
            {!open && (
              <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                {t("settingsConnectorSummary", { name: spec.title })}
              </p>
            )}
          </div>
        </div>
        <span
          className={
            connected
              ? "shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-caption font-medium text-green-700 dark:bg-green-950/40 dark:text-green-300"
              : "shrink-0 rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-caption font-medium text-[var(--color-text-muted)]"
          }
        >
          {statusLabel(state, resolved)}
        </span>
      </CollapsibleTrigger>

      <CollapsibleContent className="px-4 pb-4">
        <p className="-mt-1 mb-3 text-xs text-[var(--color-text-muted)]">
          {t("settingsConnectorIntro", { name: spec.title })}
        </p>
        {resolved && (
          <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-[var(--color-text-muted)]">
            <span className="rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
              {scopeBadgeLabel(resolved.level)}
            </span>
            {scopeNote(resolved) && <span>{scopeNote(resolved)}</span>}
          </div>
        )}
        <ConnectorForm
          spec={spec}
          connected={connected}
          state={state}
          busy={busy}
          submitPending={connect.isPending}
          disconnectPending={disconnect.isPending}
          error={connect.error ?? disconnect.error ?? oauthError}
          notice={notice}
          clearSecretsSignal={clearSecretsSignal}
          adminTenantName={isAdmin ? tenantName : undefined}
          tenantShared={tenantShared}
          onSubmit={(body, forTenant) => {
            setNotice(null);
            connect.mutate({ body, forTenant });
          }}
          onOAuthStart={
            spec.auth === "oauth"
              ? (dcDomain, forTenant) => {
                  setNotice(null);
                  setOAuthError(null);
                  oauthForTenant.current = forTenant;
                  oauth.start(
                    dcDomain,
                    forTenant
                      ? `/api/tenants/${tenantId}/connectors/${spec.name}`
                      : undefined,
                  );
                }
              : undefined
          }
          oauthPending={oauth.pending}
          onDisconnect={
            connected
              ? () => {
                  setNotice(null);
                  disconnect.mutate();
                }
              : undefined
          }
        />
      </CollapsibleContent>
    </Collapsible>
  );
}

interface Props {
  requested: string | null;
  isAdmin: boolean;
  tenantId: string;
  tenantName: string;
}

export default function ConnectorsPanel({
  requested,
  isAdmin,
  tenantId,
  tenantName,
}: Props) {
  const catalog = useConnectorCatalog();
  const mine = useMyConnectors();
  const resolved = useResolvedConnectors();
  const tenant = useTenantConnectors(tenantId);

  if (catalog.isLoading || mine.isLoading) {
    return (
      <p className="text-sm text-[var(--color-text-muted)]">
        {t("settingsConnectorsLoading")}
      </p>
    );
  }
  if (catalog.isError || !catalog.data) {
    return (
      <p className="text-sm text-red-600">
        {t("settingsConnectorsLoadFailed")}
      </p>
    );
  }

  const state = mine.data ?? {};
  const resolvedByConnector = new Map(
    (resolved.data ?? []).map((r) => [r.connector, r]),
  );
  const tenantShared = new Set(
    (tenant.data ?? []).filter((c) => c.enabled).map((c) => c.connector),
  );
  return (
    <div className="space-y-4">
      {catalog.data.map((spec) => (
        <ConnectorCard
          key={spec.name}
          spec={spec}
          requested={spec.name === requested}
          state={state[spec.name]}
          resolved={resolvedByConnector.get(spec.name)}
          tenantShared={tenantShared.has(spec.name)}
          isAdmin={isAdmin}
          tenantId={tenantId}
          tenantName={tenantName}
        />
      ))}
    </div>
  );
}
