import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { t, withNodes } from "@/i18n";
import { formatMoney } from "@/lib/formatMoney";

import { META_SEPARATOR } from "./consoleText";
import {
  formatMultiplier,
  multiplierInputValue,
  parseMultiplier,
  priceExample,
} from "./pricingMath";
import { pricingKey, useProviderPricing } from "./useProviderPricing";
import type { ApiError } from "@/api/client";
import type {
  CustomerPrices,
  PriceChange,
  PriceExample,
  PricingChange,
  ProviderClient,
  ProviderPricing,
} from "./providerApi";

// The koral's prices on the wholesale ledger:
// per resource, what its customers pay and what the platform charges its
// owner, both as multiples of the same cost.

// Example amounts are USD: cost and the platform's price are dollars, and the
// customer price is shown before any conversion to the koral's currency.
function money(cents: number): string {
  return formatMoney(cents, "USD");
}

function WorkedExample({
  resource,
  example,
}: {
  resource: string;
  example: PriceExample;
}) {
  return (
    <p className="text-xs" data-testid="price-example">
      {withNodes(
        t("consolePricingExample", {
          resource,
          cost: money(example.cost_cents),
        }),
        {
          price: <strong>{money(example.customer_price_cents)}</strong>,
          wholesale: <strong>{money(example.wholesale_cents)}</strong>,
          keeps: <strong>{money(example.owner_keeps_cents)}</strong>,
        },
      )}
    </p>
  );
}

function ChangeHistory({ changes }: { changes: PriceChange[] }) {
  if (changes.length === 0) return null;
  return (
    <>
      <h3 className="mt-5 text-xs font-medium">
        {t("consolePricingRecentChanges")}
      </h3>
      <ul
        className="mt-1 divide-y divide-[var(--color-border)]"
        aria-label={t("consolePricingChangesLabel")}
      >
        {changes.map((c) => (
          <li
            key={c.effective_from}
            className="flex items-baseline justify-between gap-3 py-1.5 text-xs"
          >
            <span>
              {t("consolePricingChangeLine", {
                model: formatMultiplier(c.model_price_multiplier_bps),
                compute: formatMultiplier(c.compute_price_multiplier_bps),
                modelWholesale: formatMultiplier(c.wholesale_model_markup_bps),
                computeWholesale: formatMultiplier(
                  c.wholesale_compute_markup_bps,
                ),
              })}
            </span>
            <span className="shrink-0 text-caption text-[var(--color-text-muted)]">
              {new Date(c.effective_from).toLocaleString()}
              {META_SEPARATOR}
              {c.changed_by}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

interface Draft {
  model: string;
  compute: string;
}

function PriceInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <label className="block" htmlFor={id}>
      <span className="text-xs font-medium">{label}</span>
      <Input
        id={id}
        inputMode="decimal"
        className="mt-1 w-32"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function BelowWholesale({
  resource,
  bps,
  markupBps,
}: {
  resource: string;
  bps: number;
  markupBps: number;
}) {
  const ex = priceExample(bps, markupBps);
  if (ex.owner_keeps_cents >= 0) return null;
  return (
    <p role="alert" className="text-xs text-amber-700 dark:text-amber-300">
      {t("consolePricingBelowWholesale", {
        resource,
        price: formatMultiplier(bps),
        wholesale: formatMultiplier(markupBps),
        loss: money(-ex.owner_keeps_cents),
        cost: money(ex.cost_cents),
      })}
    </p>
  );
}

function PriceEditor({
  pricing,
  client,
  disabled,
}: {
  pricing: ProviderPricing;
  client: ProviderClient;
  disabled: boolean;
}) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft>(() => ({
    model: multiplierInputValue(pricing.model_price_multiplier_bps),
    compute: multiplierInputValue(pricing.compute_price_multiplier_bps),
  }));
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const model = parseMultiplier(draft.model);
  const compute = parseMultiplier(draft.compute);
  const next: CustomerPrices | null =
    model === null || compute === null
      ? null
      : {
          model_price_multiplier_bps: model,
          compute_price_multiplier_bps: compute,
        };
  const unchanged =
    model === pricing.model_price_multiplier_bps &&
    compute === pricing.compute_price_multiplier_bps;
  const invalid =
    (model === null && draft.model.trim() !== "") ||
    (compute === null && draft.compute.trim() !== "");

  const save = useMutation<PricingChange, ApiError, CustomerPrices>({
    mutationFn: (value) => client.putPricing(value),
    onSuccess: (result) => {
      qc.setQueryData(pricingKey, result.pricing);
      setConfirming(false);
      setDraft({
        model: multiplierInputValue(result.pricing.model_price_multiplier_bps),
        compute: multiplierInputValue(
          result.pricing.compute_price_multiplier_bps,
        ),
      });
      setNotice(
        result.changed
          ? t("consolePricingSaved", {
              model: formatMultiplier(
                result.pricing.model_price_multiplier_bps,
              ),
              compute: formatMultiplier(
                result.pricing.compute_price_multiplier_bps,
              ),
            })
          : t("consolePricingUnchanged"),
      );
    },
    onError: () => {
      setConfirming(false);
      void qc.invalidateQueries({ queryKey: pricingKey });
    },
  });

  const edit = (field: keyof Draft) => (v: string) => {
    setNotice(null);
    setDraft((d) => ({ ...d, [field]: v }));
  };

  return (
    <div className="mt-4 rounded-md border border-[var(--color-border)] p-3">
      <h3 className="text-xs font-medium">{t("consolePricingEditTitle")}</h3>
      <form
        className="mt-2 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          setNotice(null);
          save.reset();
          setConfirming(true);
        }}
      >
        <div className="flex flex-wrap gap-4">
          <PriceInput
            label={t("consolePricingModelLabel")}
            value={draft.model}
            onChange={edit("model")}
          />
          <PriceInput
            label={t("consolePricingComputeLabel")}
            value={draft.compute}
            onChange={edit("compute")}
          />
        </div>
        {invalid && (
          <p className="text-xs text-red-600">{t("consolePricingInvalid")}</p>
        )}
        {model !== null && (
          <BelowWholesale
            resource={t("consolePricingModel")}
            bps={model}
            markupBps={pricing.wholesale_model_markup_bps}
          />
        )}
        {compute !== null && (
          <BelowWholesale
            resource={t("consolePricingCompute")}
            bps={compute}
            markupBps={pricing.wholesale_compute_markup_bps}
          />
        )}
        <Button
          type="submit"
          size="sm"
          disabled={disabled || save.isPending || next === null || unchanged}
        >
          {t("consolePricingSave")}
        </Button>
      </form>

      {save.isError && (
        <p
          role="alert"
          className="mt-2 rounded bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300"
        >
          {t("consolePricingSaveFailed", {
            detail: save.error.detail ?? save.error.message,
          })}
        </p>
      )}
      {notice && (
        <p className="mt-2 rounded bg-green-50 px-3 py-2 text-xs text-green-700 dark:bg-green-950/40 dark:text-green-300">
          {notice}
        </p>
      )}

      <Dialog
        open={confirming && next !== null}
        onOpenChange={(open) => {
          if (!open && !save.isPending) setConfirming(false);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {next !== null &&
                t("consolePricingConfirmTitle", {
                  model: formatMultiplier(next.model_price_multiplier_bps),
                  compute: formatMultiplier(next.compute_price_multiplier_bps),
                })}
            </DialogTitle>
            <DialogDescription>
              {t("consolePricingConfirmBody")}
            </DialogDescription>
          </DialogHeader>
          {next !== null && (
            <>
              <WorkedExample
                resource={t("consolePricingModel")}
                example={priceExample(
                  next.model_price_multiplier_bps,
                  pricing.wholesale_model_markup_bps,
                )}
              />
              <WorkedExample
                resource={t("consolePricingCompute")}
                example={priceExample(
                  next.compute_price_multiplier_bps,
                  pricing.wholesale_compute_markup_bps,
                )}
              />
            </>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={save.isPending}
              onClick={() => setConfirming(false)}
            >
              {t("consoleCancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={save.isPending || next === null}
              onClick={() => {
                if (next !== null) save.mutate(next);
              }}
            >
              {save.isPending ? t("consoleSaving") : t("consolePricingConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// The koral's balance with the platform: what the wholesale draws come out
// of. At zero every team of the koral is refused new work, which is why its
// members are sent here (the paused page links to this section).
function OwnerBalance({
  balance,
}: {
  balance: ProviderPricing["owner_balance"];
}) {
  const low =
    !balance.refusing_work &&
    balance.balance_usd_cents < balance.warn_below_usd_cents;
  return (
    <div
      className="mt-3 space-y-1"
      id="owner-balance"
      data-testid="owner-balance"
    >
      <p className="text-sm">
        {withNodes(t("consoleOwnerBalanceLine"), {
          amount: <strong>{money(balance.balance_usd_cents)}</strong>,
        })}
      </p>
      {balance.refusing_work && (
        <p className="text-xs text-red-600" role="alert">
          {t("consoleOwnerBalanceEmpty")}
        </p>
      )}
      {low && (
        <p className="text-xs text-amber-600">{t("consoleOwnerBalanceLow")}</p>
      )}
    </div>
  );
}

interface Props {
  client: ProviderClient;
  disabled?: boolean;
}

export function ProviderPricingSection({ client, disabled = false }: Props) {
  const pricing = useProviderPricing(client);
  const data = pricing.data;

  return (
    <section className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <h2 className="text-sm font-medium">{t("consolePricingTitle")}</h2>
      <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
        {t("consolePricingIntro")}
      </p>

      {pricing.isLoading && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("consolePricingLoading")}
        </p>
      )}
      {pricing.isError && (
        <p className="mt-3 text-xs text-red-600">
          {pricing.error.detail ?? pricing.error.message}
        </p>
      )}

      {data && (
        <>
          <OwnerBalance balance={data.owner_balance} />
          <ul
            className="mt-3 space-y-1 text-sm"
            aria-label={t("consolePricingCurrentLabel")}
            data-testid="current-price"
          >
            {(
              [
                [
                  t("consolePricingModel"),
                  data.model_price_multiplier_bps,
                  data.wholesale_model_markup_bps,
                ],
                [
                  t("consolePricingCompute"),
                  data.compute_price_multiplier_bps,
                  data.wholesale_compute_markup_bps,
                ],
              ] as const
            ).map(([resource, price, wholesale]) => (
              <li key={resource}>
                {withNodes(t("consolePricingResourceLine", { resource }), {
                  price: <strong>{formatMultiplier(price)}</strong>,
                  wholesale: <strong>{formatMultiplier(wholesale)}</strong>,
                })}
              </li>
            ))}
          </ul>
          <div className="mt-2 space-y-1">
            <WorkedExample
              resource={t("consolePricingModel")}
              example={data.model_example}
            />
            <WorkedExample
              resource={t("consolePricingCompute")}
              example={data.compute_example}
            />
          </div>
          <PriceEditor pricing={data} client={client} disabled={disabled} />
          <ChangeHistory changes={data.changes} />
        </>
      )}
    </section>
  );
}
