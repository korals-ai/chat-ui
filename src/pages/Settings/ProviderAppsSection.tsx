import { useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { t } from "@/i18n";

const DOOR = "/api/me/provider/apps";
const PROVIDER_APPS_KEY = ["provider-console", "apps"] as const;

interface ProviderAppsSettings {
  apps_public_allowed: boolean;
  apps_max_per_tenant: number;
}

function parseMax(raw: string): number | null {
  if (!/^\d{1,4}$/.test(raw.trim())) return null;
  return Number(raw.trim());
}

function AppsForm({ settings }: { settings: ProviderAppsSettings }) {
  const api = useApiClient();
  const qc = useQueryClient();
  const publicId = useId();
  const maxId = useId();
  const [publicAllowed, setPublicAllowed] = useState(
    settings.apps_public_allowed,
  );
  const [maxDraft, setMaxDraft] = useState(
    String(settings.apps_max_per_tenant),
  );
  const [saved, setSaved] = useState(false);
  const max = parseMax(maxDraft);
  const unchanged =
    publicAllowed === settings.apps_public_allowed &&
    max === settings.apps_max_per_tenant;

  const save = useMutation<
    ProviderAppsSettings,
    ApiError,
    ProviderAppsSettings
  >({
    mutationFn: (body) => api.patch<ProviderAppsSettings>(DOOR, body),
    onSuccess: (result) => {
      qc.setQueryData(PROVIDER_APPS_KEY, result);
      setSaved(true);
    },
  });

  return (
    <form
      className="mt-3 flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (max === null) return;
        setSaved(false);
        save.mutate({
          apps_public_allowed: publicAllowed,
          apps_max_per_tenant: max,
        });
      }}
    >
      <div className="flex items-start gap-2">
        <input
          id={publicId}
          type="checkbox"
          className="mt-0.5 pointer-coarse:size-5"
          checked={publicAllowed}
          onChange={(e) => {
            setSaved(false);
            setPublicAllowed(e.target.checked);
          }}
        />
        <label htmlFor={publicId} className="text-xs">
          <span className="font-medium">
            {t("settingsProviderAppsPublicLabel")}
          </span>
          <span className="block text-[var(--color-text-muted)]">
            {t("settingsProviderAppsPublicHint")}
          </span>
        </label>
      </div>
      <label htmlFor={maxId} className="block">
        <span className="text-xs font-medium">
          {t("settingsProviderAppsMaxLabel")}
        </span>
        <Input
          id={maxId}
          inputMode="numeric"
          className="mt-1 w-24"
          value={maxDraft}
          onChange={(e) => {
            setSaved(false);
            setMaxDraft(e.target.value);
          }}
        />
      </label>
      {max === null && (
        <p className="text-xs text-[var(--color-destructive)]">
          {t("settingsProviderAppsMaxInvalid")}
        </p>
      )}
      {save.error && (
        <p role="alert" className="text-xs text-[var(--color-destructive)]">
          {save.error.detail ?? save.error.message}
        </p>
      )}
      {saved && !save.error && (
        <p role="status" className="text-xs text-[var(--color-text-muted)]">
          {t("settingsProviderAppsSaved")}
        </p>
      )}
      <div>
        <Button
          type="submit"
          size="sm"
          className="pointer-coarse:h-[44px]"
          disabled={max === null || unchanged || save.isPending}
        >
          {t("settingsProviderAppsSave")}
        </Button>
      </div>
    </form>
  );
}

export default function ProviderAppsSection() {
  const api = useApiClient();
  const settings = useQuery<ProviderAppsSettings, ApiError>({
    queryKey: PROVIDER_APPS_KEY,
    queryFn: () => api.get<ProviderAppsSettings>(DOOR),
  });
  return (
    <section className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <h2 className="text-sm font-medium">{t("settingsProviderAppsTitle")}</h2>
      <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
        {t("settingsProviderAppsIntro")}
      </p>
      {settings.isPending && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("settingsProviderAppsLoading")}
        </p>
      )}
      {settings.isError && (
        <div role="alert" className="mt-3 flex items-center gap-2 text-xs">
          <span className="text-[var(--color-destructive)]">
            {t("settingsProviderAppsLoadFailed")}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="pointer-coarse:h-[44px]"
            onClick={() => settings.refetch()}
          >
            {t("retry")}
          </Button>
        </div>
      )}
      {settings.data && <AppsForm settings={settings.data} />}
    </section>
  );
}
