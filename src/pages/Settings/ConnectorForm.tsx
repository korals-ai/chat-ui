import { useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ApiError } from "@/auth/apiClient";
import { t } from "@/i18n";
import {
  buildConnectBody,
  isWriteOnlyField,
  ZOHO_DEFAULT_DC_DOMAIN,
  zohoDcDomains,
  type ConnectorField,
  type ConnectorFormSpec,
  type ConnectorPublicState,
} from "@/lib/connectors";

type FieldValue = string | boolean;

function blankAllowed(f: ConnectorField, connected: boolean): boolean {
  return (
    !f.required || f.type === "checkbox" || (connected && isWriteOnlyField(f))
  );
}

function initialValues(
  spec: ConnectorFormSpec,
  state: ConnectorPublicState | undefined,
): Record<string, FieldValue> {
  const out: Record<string, FieldValue> = {};
  for (const f of spec.fields) {
    if (f.type === "checkbox") {
      out[f.key] = Boolean(state?.[f.key]);
    } else if (isWriteOnlyField(f)) {
      out[f.key] = "";
    } else {
      const prior = state?.[f.key];
      out[f.key] = typeof prior === "string" ? prior : "";
    }
  }
  return out;
}

interface Props {
  spec: ConnectorFormSpec;
  connected: boolean;
  state?: ConnectorPublicState;
  busy: boolean;
  submitPending?: boolean;
  disconnectPending?: boolean;
  error?: ApiError | null;
  notice?: string | null;
  clearSecretsSignal?: number;
  adminTenantName?: string;
  tenantShared?: boolean;
  onSubmit: (body: Record<string, unknown>, forTenant: boolean) => void;
  onDisconnect?: () => void;
  onOAuthStart?: (dcDomain: string | undefined, forTenant: boolean) => void;
  oauthPending?: boolean;
  onCancel?: () => void;
  cancelLabel?: string;
  connectLocked?: boolean;
  audience?: string;
  disconnectLabel?: string;
}

export default function ConnectorForm({
  spec,
  connected,
  state,
  busy,
  submitPending,
  disconnectPending,
  error,
  notice,
  clearSecretsSignal,
  adminTenantName,
  tenantShared = false,
  onSubmit,
  onDisconnect,
  onOAuthStart,
  oauthPending,
  onCancel,
  cancelLabel = t("settingsConnectorNotNow"),
  connectLocked = false,
  audience,
  disconnectLabel = t("settingsConnectorDisconnect"),
}: Props) {
  const isOAuth = spec.auth === "oauth";
  const isZoho = spec.oauth_provider === "zoho";
  const providerLabel =
    spec.oauth_provider === "google"
      ? t("settingsConnectorGoogleAccount")
      : spec.title;
  const [values, setValues] = useState<Record<string, FieldValue>>(() =>
    initialValues(spec, state),
  );
  const [showHelp, setShowHelp] = useState(false);
  const [forTenant, setForTenant] = useState(false);
  const [dcDomain, setDcDomain] = useState(ZOHO_DEFAULT_DC_DOMAIN);

  const [seenSignal, setSeenSignal] = useState(clearSecretsSignal);
  if (clearSecretsSignal !== seenSignal) {
    setSeenSignal(clearSecretsSignal);
    setValues((prev) => {
      const next = { ...prev };
      for (const f of spec.fields) {
        if (isWriteOnlyField(f)) next[f.key] = "";
      }
      return next;
    });
    setForTenant(false);
  }

  const canSubmit = useMemo(() => {
    if (busy || connectLocked) return false;
    return spec.fields.every(
      (f) =>
        blankAllowed(f, connected) || String(values[f.key] ?? "").trim() !== "",
    );
  }, [busy, connectLocked, connected, spec.fields, values]);

  function setField(key: string, v: FieldValue) {
    setValues((prev) => ({ ...prev, [key]: v }));
  }

  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) onSubmit(buildConnectBody(spec, values), forTenant);
      }}
    >
      {spec.fields.map((f) =>
        f.type === "checkbox" ? (
          <label
            key={f.key}
            className="flex items-start gap-2 rounded border border-[var(--color-border)] p-3"
          >
            <input
              type="checkbox"
              className="mt-0.5"
              checked={Boolean(values[f.key])}
              onChange={(e) => setField(f.key, e.target.checked)}
            />
            <span className="text-xs">
              <span className="font-medium">{f.label}</span>
              {f.help && (
                <span className="mt-0.5 block text-caption text-[var(--color-text-muted)]">
                  {f.help}
                </span>
              )}
            </span>
          </label>
        ) : (
          <label key={f.key} className="block">
            <span className="text-xs font-medium">
              {f.label}
              {!f.required && (
                <span className="text-[var(--color-text-muted)]">
                  {" "}
                  {t("settingsConnectorOptional")}
                </span>
              )}
              {isWriteOnlyField(f) && connected
                ? ` ${t("settingsConnectorKeepSaved")}`
                : ""}
            </span>
            <Input
              type={f.type}
              className="mt-1 w-full"
              value={String(values[f.key] ?? "")}
              onChange={(e) => setField(f.key, e.target.value)}
              required={!blankAllowed(f, connected)}
              autoComplete={isWriteOnlyField(f) ? "off" : undefined}
              placeholder={f.placeholder ?? undefined}
            />
            {f.help && (
              <span className="mt-1 block text-caption text-[var(--color-text-muted)]">
                {f.help}
              </span>
            )}
          </label>
        ),
      )}

      {}
      {adminTenantName && (
        <label className="flex items-start gap-2 rounded border border-[var(--color-border)] p-3">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={forTenant}
            onChange={(e) => setForTenant(e.target.checked)}
          />
          <span className="text-xs font-medium">
            {t(
              isOAuth
                ? "settingsConnectorShareWithEveryone"
                : "settingsConnectorSaveForEveryone",
              { team: adminTenantName },
            )}
            <span className="mt-0.5 block text-caption font-normal text-[var(--color-text-muted)]">
              {t("settingsConnectorTenantHelp")}
            </span>
          </span>
        </label>
      )}
      {isOAuth && forTenant && (
        <div
          role="alert"
          className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {t("settingsConnectorTenantOAuthWarning", {
            team: adminTenantName ?? "",
            name: providerLabel,
          })}
        </div>
      )}

      {spec.setup_instructions && (
        <div>
          <button
            type="button"
            className="text-caption font-medium text-[var(--color-accent)] underline underline-offset-2"
            onClick={() => setShowHelp((v) => !v)}
            aria-expanded={showHelp}
          >
            {showHelp
              ? t("settingsConnectorHideSetup")
              : t("settingsConnectorHowToConnect", { name: spec.title })}
          </button>
          {showHelp && (
            <div className="mt-2 whitespace-pre-line rounded bg-[var(--color-surface-2)] px-3 py-2 text-caption text-[var(--color-text-muted)]">
              {spec.setup_instructions}
            </div>
          )}
        </div>
      )}

      {notice && (
        <div className="rounded bg-green-50 px-3 py-2 text-xs text-green-700 dark:bg-green-950/40 dark:text-green-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {error.detail ?? error.message}
        </div>
      )}

      {isOAuth && isZoho && (
        <label className="block">
          <span className="text-xs font-medium">
            {t("settingsConnectorZohoRegion")}
          </span>
          <select
            className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-sm"
            value={dcDomain}
            onChange={(e) => setDcDomain(e.target.value)}
            disabled={busy || oauthPending}
            aria-label={t("settingsConnectorZohoRegion")}
          >
            {zohoDcDomains().map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-caption text-[var(--color-text-muted)]">
            {t("settingsConnectorZohoRegionHelp")}
          </span>
        </label>
      )}

      <div className="flex items-center gap-2 pt-1">
        {isOAuth && onOAuthStart && (
          <Button
            type="button"
            disabled={busy || oauthPending || connectLocked}
            onClick={() =>
              onOAuthStart(isZoho ? dcDomain : undefined, forTenant)
            }
          >
            {oauthPending
              ? t("settingsConnectorWaitingFor", { name: providerLabel })
              : forTenant
                ? t("settingsConnectorConnectForEveryone", {
                    name: providerLabel,
                  })
                : audience
                  ? t(
                      connected
                        ? "settingsConnectorReconnectFor"
                        : "settingsConnectorConnectFor",
                      { name: providerLabel, audience },
                    )
                  : t(
                      connected
                        ? "settingsConnectorReconnect"
                        : "settingsConnectorConnect",
                      { name: providerLabel },
                    )}
          </Button>
        )}
        {}
        {(!isOAuth ||
          (spec.fields.length > 0 &&
            (forTenant ? tenantShared : connected))) && (
          <Button type="submit" disabled={!canSubmit}>
            {submitPending
              ? t("settingsSaving")
              : isOAuth
                ? t("settingsConnectorSaveOptions")
                : audience
                  ? t(
                      connected
                        ? "settingsConnectorUpdateFor"
                        : "settingsConnectorSaveFor",
                      { name: spec.title, audience },
                    )
                  : t(
                      connected
                        ? "settingsConnectorUpdate"
                        : "settingsConnectorConnect",
                      { name: spec.title },
                    )}
          </Button>
        )}
        {connected && onDisconnect && (
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onDisconnect}
          >
            {disconnectPending
              ? t("settingsConnectorDisconnecting")
              : disconnectLabel}
          </Button>
        )}
        {onCancel && (
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
        )}
      </div>
    </form>
  );
}
