import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import { t } from "@/i18n";
import {
  useConnectorOAuth,
  type ConnectorFormSpec,
  type ConnectorPublicState,
} from "@/lib/connectors";

import ConnectorForm from "./ConnectorForm";
import type { SharedConnectorsDoor } from "./sharedConnectorsDoor";

const connectorsKey = (door: string) => ["shared-connectors", door] as const;

export interface ProviderConnectorItem {
  spec: ConnectorFormSpec;
  shared: boolean;
  state: ConnectorPublicState;
  granted_account?: string | null;
}

interface ProviderConnectorsOut {
  connectors: ProviderConnectorItem[];
}

function sharedLabel(
  item: ProviderConnectorItem,
  share: SharedConnectorsDoor,
): string {
  if (!item.shared) return share.notShared;
  return item.granted_account
    ? share.sharedAllAs(item.granted_account)
    : share.sharedAll;
}

function ConnectorRow({
  item,
  share,
}: {
  item: ProviderConnectorItem;
  share: SharedConnectorsDoor;
}) {
  const { spec } = item;
  const api = useApiClient();
  const qc = useQueryClient();
  const [error, setError] = useState<ApiError | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [clearSecretsSignal, setClearSecretsSignal] = useState(0);
  const isOAuth = spec.auth === "oauth";
  const door = `${share.door}/${spec.name}`;
  const settled = () => {
    setError(null);
    setClearSecretsSignal((n) => n + 1);
    void qc.invalidateQueries({ queryKey: connectorsKey(share.door) });
  };

  const oauth = useConnectorOAuth(spec.name, (ok, err) => {
    if (ok) settled();
    else setError(err ?? null);
  });
  const save = useMutation<unknown, ApiError, Record<string, unknown>>({
    mutationFn: (body) => api.post(door, body),
    onSuccess: settled,
    onError: setError,
  });
  const disable = useMutation<unknown, ApiError, void>({
    mutationFn: () => api.del(door),
    onSuccess: settled,
    onError: setError,
  });

  return (
    <li
      className="px-3 py-3 text-xs"
      data-testid={`provider-connector-${spec.name}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{spec.title}</span>
        <span className="text-[var(--color-text-muted)]">
          {sharedLabel(item, share)}
        </span>
      </div>

      <div
        role="note"
        className="mt-2 rounded bg-amber-50 px-3 py-2 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
      >
        {share.warning(isOAuth, spec.title)}
      </div>
      <label className="mt-2 flex items-start gap-2">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={acknowledged}
          onChange={(e) => setAcknowledged(e.target.checked)}
        />
        <span>{share.acknowledge}</span>
      </label>

      <ConnectorForm
        spec={spec}
        connected={item.shared}
        state={item.state}
        busy={oauth.pending || save.isPending || disable.isPending}
        submitPending={save.isPending}
        disconnectPending={disable.isPending}
        error={error}
        clearSecretsSignal={clearSecretsSignal}
        connectLocked={!acknowledged}
        audience={share.audience}
        disconnectLabel={t("settingsProviderStopSharing")}
        onSubmit={(body) => save.mutate(body)}
        onDisconnect={() => disable.mutate()}
        onOAuthStart={(dcDomain) => {
          setError(null);
          oauth.start(dcDomain, door);
        }}
        oauthPending={oauth.pending}
      />
    </li>
  );
}

export default function ProviderConnectorsSection({
  share,
}: {
  share: SharedConnectorsDoor;
}) {
  const api = useApiClient();
  const list = useQuery({
    queryKey: connectorsKey(share.door),
    queryFn: async () =>
      (await api.get<ProviderConnectorsOut>(share.door)).connectors,
  });

  return (
    <section className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <h2 className="text-sm font-medium">{share.title}</h2>
      <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
        {share.intro}
      </p>
      {list.isLoading && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("settingsConnectorsLoading")}
        </p>
      )}
      {list.isError && (
        <p className="mt-3 text-xs text-red-600">
          {t("settingsConnectorsLoadFailedShort")}
        </p>
      )}
      {list.data && list.data.length === 0 && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("settingsProviderConnectorsNone")}
        </p>
      )}
      {list.data && list.data.length > 0 && (
        <ul className="mt-3 divide-y divide-[var(--color-border)] rounded border border-[var(--color-border)]">
          {list.data.map((item) => (
            <ConnectorRow key={item.spec.name} item={item} share={share} />
          ))}
        </ul>
      )}
    </section>
  );
}
