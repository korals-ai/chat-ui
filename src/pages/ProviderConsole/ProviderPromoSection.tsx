import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import { formatMoney } from "@/lib/formatMoney";

import { META_SEPARATOR } from "./consoleText";
import { PromoGiveCreditForm } from "./PromoGiveCreditForm";
import { PromoTakeBackDialog } from "./PromoTakeBackDialog";
import { teamName } from "./promoTeamName";
import { useProviderPricing } from "./useProviderPricing";
import type { ApiError } from "@/api/client";
import type {
  PromoGrant,
  ProviderClient,
  ProviderTenantRow,
} from "./providerApi";

const tenantsKey = ["provider-console", "tenants"] as const;
const promoKey = (tenantId: string) =>
  ["provider-console", "promo-grants", tenantId] as const;

function canTakeBack(grant: PromoGrant): boolean {
  return (
    grant.reverses_grant_id === null && grant.reversed_by_grant_id === null
  );
}

function GrantRow({
  grant,
  onTakeBack,
  disabled,
}: {
  grant: PromoGrant;
  onTakeBack: (grant: PromoGrant) => void;
  disabled: boolean;
}) {
  const isReversal = grant.reverses_grant_id !== null;
  return (
    <li
      className="flex items-start justify-between gap-3 py-1.5 text-xs"
      data-testid={`promo-grant-${grant.id}`}
    >
      <div className="min-w-0">
        <div>
          <span className="font-medium tabular-nums">
            {grant.amount_cents > 0 ? "+" : ""}
            {formatMoney(grant.amount_cents, grant.currency)}
          </span>{" "}
          {isReversal
            ? t("consolePromoGrantTakenBack")
            : t("consolePromoGrantGiven")}
          {META_SEPARATOR}
          {grant.reference}
        </div>
        <div className="text-caption text-[var(--color-text-muted)]">
          {[
            new Date(grant.created_at).toLocaleString(),
            grant.granted_by,
            grant.note && isReversal
              ? t("consolePromoGrantReason", { note: grant.note })
              : grant.note,
          ]
            .filter(Boolean)
            .join(META_SEPARATOR)}
        </div>
      </div>
      {canTakeBack(grant) ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={() => onTakeBack(grant)}
        >
          {t("consolePromoTakeBack")}
        </Button>
      ) : (
        !isReversal && (
          <span className="shrink-0 text-caption text-[var(--color-text-muted)]">
            {t("consolePromoTakenBack")}
          </span>
        )
      )}
    </li>
  );
}

function TeamPromoCredit({
  tenant,
  currency,
  client,
  disabled,
}: {
  tenant: ProviderTenantRow;
  currency: string;
  client: ProviderClient;
  disabled: boolean;
}) {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [takingBack, setTakingBack] = useState<PromoGrant | null>(null);

  const grants = useQuery<PromoGrant[], ApiError>({
    queryKey: promoKey(tenant.company_id),
    queryFn: () => client.listPromoGrants(tenant.company_id),
    retry: false,
  });

  function refresh(msg: string) {
    setNotice(msg);
    void qc.invalidateQueries({ queryKey: promoKey(tenant.company_id) });
  }

  return (
    <div className="mt-2 rounded-md border border-[var(--color-border)] p-3">
      {currency ? (
        <PromoGiveCreditForm
          tenant={tenant}
          currency={currency}
          client={client}
          disabled={disabled}
          onGiven={(r) =>
            refresh(
              r.created
                ? t("consolePromoAdded", {
                    amount: formatMoney(r.grant.amount_cents, r.grant.currency),
                    team: teamName(tenant),
                  })
                : t("consolePromoAlreadyGiven"),
            )
          }
        />
      ) : (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t("consolePromoNoCurrency")}
        </p>
      )}
      {notice && <p className="mt-2 text-xs text-emerald-600">{notice}</p>}

      <h4 className="mt-3 text-xs font-medium">
        {t("consolePromoGivenHeading")}
      </h4>
      {grants.isLoading && (
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">
          {t("loading")}
        </p>
      )}
      {grants.isError && (
        <p className="mt-1 text-xs text-red-600">
          {grants.error.detail ?? grants.error.message}
        </p>
      )}
      {grants.data && grants.data.length === 0 && (
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">
          {t("consolePromoNoneYet")}
        </p>
      )}
      {grants.data && grants.data.length > 0 && (
        <ul
          className="mt-1 divide-y divide-[var(--color-border)]"
          aria-label={t("consolePromoGivenListLabel", {
            team: teamName(tenant),
          })}
        >
          {grants.data.map((g) => (
            <GrantRow
              key={g.id}
              grant={g}
              disabled={disabled}
              onTakeBack={(grant) => {
                setNotice(null);
                setTakingBack(grant);
              }}
            />
          ))}
        </ul>
      )}

      <PromoTakeBackDialog
        grant={takingBack}
        tenant={tenant}
        client={client}
        onClose={() => setTakingBack(null)}
        onDone={(r) => {
          setTakingBack(null);
          refresh(
            r.created
              ? t("consolePromoTookBack", {
                  amount: formatMoney(-r.grant.amount_cents, r.grant.currency),
                })
              : t("consolePromoAlreadyTakenBack"),
          );
        }}
      />
    </div>
  );
}

function TeamRow({
  tenant,
  currency,
  client,
  disabled,
}: {
  tenant: ProviderTenantRow;
  currency: string;
  client: ProviderClient;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <li className="py-2" data-testid={`promo-team-${tenant.company_id}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium">{teamName(tenant)}</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? t("consoleClose") : t("consolePromoTitle")}
        </Button>
      </div>
      {open && (
        <TeamPromoCredit
          tenant={tenant}
          currency={currency}
          client={client}
          disabled={disabled}
        />
      )}
    </li>
  );
}

interface Props {
  client: ProviderClient;
  disabled?: boolean;
}

export function ProviderPromoSection({ client, disabled = false }: Props) {
  const pricing = useProviderPricing(client);
  const tenants = useQuery<ProviderTenantRow[], ApiError>({
    queryKey: tenantsKey,
    queryFn: () => client.listTenants(),
    retry: false,
  });

  return (
    <section className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <h2 className="text-sm font-medium">{t("consolePromoTitle")}</h2>
      <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
        {t("consolePromoIntro")}
      </p>
      {tenants.isLoading && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("consoleLoadingTeams")}
        </p>
      )}
      {tenants.isError && (
        <p className="mt-3 text-xs text-red-600">
          {tenants.error.detail ?? tenants.error.message}
        </p>
      )}
      {pricing.isError && (
        <p className="mt-3 text-xs text-red-600">
          {pricing.error.detail ?? pricing.error.message}
        </p>
      )}
      {tenants.data && tenants.data.length === 0 && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("consoleNoTeams")}
        </p>
      )}
      {tenants.data && tenants.data.length > 0 && pricing.data && (
        <ul className="mt-2 divide-y divide-[var(--color-border)]">
          {tenants.data.map((row) => (
            <TeamRow
              key={row.company_id}
              tenant={row}
              currency={pricing.data.billing_currency}
              client={client}
              disabled={disabled}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
