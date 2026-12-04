import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/Collapsible";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { useApiClient, type ApiError } from "@/auth/apiClient";
import {
  RESOLVED_CONNECTORS_KEY,
  TENANT_CONNECTORS_KEY,
  useTenantConnectors,
  type TenantConnectorItem,
} from "@/lib/connectors";

interface RowProps {
  item: TenantConnectorItem;
  tenantId: string;
  isAdmin: boolean;
}

function Row({ item, tenantId, isAdmin }: RowProps) {
  const api = useApiClient();
  const qc = useQueryClient();
  const [error, setError] = useState<ApiError | null>(null);

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: TENANT_CONNECTORS_KEY(tenantId) });
    void qc.invalidateQueries({ queryKey: RESOLVED_CONNECTORS_KEY });
  };

  const disable = useMutation<unknown, ApiError, void>({
    mutationFn: () =>
      api.del(`/api/tenants/${tenantId}/connectors/${item.connector}`),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: setError,
  });

  const takeOver = useMutation<unknown, ApiError, void>({
    mutationFn: () =>
      api.post(
        `/api/tenants/${tenantId}/connectors/${item.connector}/take-over`,
        {},
      ),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: setError,
  });

  const busy = disable.isPending || takeOver.isPending;

  return (
    <li className="flex flex-col gap-1.5 px-3 py-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <span className="font-medium">{item.target_title}</span>
          <span className="ms-2 truncate text-[var(--color-text-muted)]">
            {item.granted_account
              ? t("settingsTenantConnectorOwnedByActsAs", {
                  owner: item.owner_name,
                  account: item.granted_account,
                })
              : t("settingsTenantConnectorOwnedBy", { owner: item.owner_name })}
          </span>
        </span>
        <span
          className={
            item.enabled
              ? "shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-caption font-medium text-green-700 dark:bg-green-950/40 dark:text-green-300"
              : "shrink-0 rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-caption font-medium text-[var(--color-text-muted)]"
          }
        >
          {item.enabled
            ? t("settingsTenantConnectorEnabled")
            : t("settingsTenantConnectorDisabled")}
        </span>
      </div>
      {isAdmin && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy || !item.enabled}
            onClick={() => disable.mutate()}
          >
            {disable.isPending
              ? t("settingsTenantConnectorDisabling")
              : t("settingsTenantConnectorDisable")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => takeOver.mutate()}
          >
            {takeOver.isPending
              ? t("settingsTenantConnectorTakingOver")
              : t("settingsTenantConnectorTakeOver")}
          </Button>
        </div>
      )}
      {error && (
        <div className="rounded bg-red-50 px-2 py-1 text-caption text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {error.detail ?? error.message}
        </div>
      )}
    </li>
  );
}

interface Props {
  tenantId: string;
  isAdmin: boolean;
}

export default function TenantConnectorsPanel({ tenantId, isAdmin }: Props) {
  const list = useTenantConnectors(tenantId);
  const [open, setOpen] = useState(false);
  const items = list.data ?? [];
  const countLabel =
    items.length === 0
      ? t("settingsTenantConnectorsNone")
      : t(
          items.length === 1
            ? "settingsTenantConnectorsCount_one"
            : "settingsTenantConnectorsCount_other",
          { n: items.length },
        );

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      data-testid="team-connections-panel"
      className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      <CollapsibleTrigger
        className="flex w-full items-start justify-between gap-3 p-4 text-start"
        aria-label={
          open
            ? t("settingsTenantConnectorsCollapse")
            : t("settingsTenantConnectorsExpand")
        }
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
            <h3 className="text-sm font-medium">
              {t("settingsTenantConnectorsTitle")}
            </h3>
            {!open && (
              <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                {t("settingsTenantConnectorsSummary")}
              </p>
            )}
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-caption font-medium text-[var(--color-text-muted)]">
          {countLabel}
        </span>
      </CollapsibleTrigger>

      <CollapsibleContent className="px-4 pb-4">
        <p className="-mt-1 mb-3 text-xs text-[var(--color-text-muted)]">
          {isAdmin
            ? t("settingsTenantConnectorsIntroAdmin")
            : t("settingsTenantConnectorsIntro")}
        </p>
        {list.isLoading ? (
          <p className="text-xs text-[var(--color-text-muted)]">
            {t("loading")}
          </p>
        ) : items.length === 0 ? (
          <p className="text-xs text-[var(--color-text-muted)]">
            {t("settingsTenantConnectorsEmpty")}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)] rounded border border-[var(--color-border)]">
            {items.map((item) => (
              <Row
                key={`${item.connector}:${item.target_key}`}
                item={item}
                tenantId={tenantId}
                isAdmin={isAdmin}
              />
            ))}
          </ul>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}
