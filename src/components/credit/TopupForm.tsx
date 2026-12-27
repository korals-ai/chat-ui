import { useState } from "react";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import { framedByAnotherSite } from "@/auth/signInTab";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { t } from "@/i18n";
import { webAddress } from "@/lib/basePath";
import { formatMoney } from "@/lib/formatMoney";
import { leaveApp } from "@/lib/leaveApp";

import { customAmountCents, topupPresets } from "./topupInput";
import type { Credit } from "./useCredit";

interface TopupResponse {
  checkout_url: string;
}

export function TopupForm({ credit }: { credit: Credit }) {
  const api = useApiClient();
  const presets = topupPresets(credit.topup_min_cents, credit.topup_max_cents);
  const [selected, setSelected] = useState<number | "custom">(
    presets[1] ?? presets[0] ?? "custom",
  );
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amount = selected === "custom" ? customAmountCents(custom) : selected;
  const min = formatMoney(credit.topup_min_cents, credit.currency);
  const max = formatMoney(credit.topup_max_cents, credit.currency);
  const valid =
    amount !== null &&
    amount >= credit.topup_min_cents &&
    amount <= credit.topup_max_cents;

  const start = async () => {
    if (!valid || amount === null) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<TopupResponse>("/api/tenants/me/credit/topups", {
        amount_cents: amount,
        web_address: webAddress(),
      });
      if (!r?.checkout_url) throw new Error(t("settingsTopupNoPaymentPage"));
      leaveApp(r.checkout_url);
      if (framedByAnotherSite()) setBusy(false);
    } catch (e) {
      const err = e as ApiError;
      setError(err.detail ?? err.message ?? t("settingsTopupStartFailed"));
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3" data-testid="topup-form">
      <div
        className="flex flex-wrap gap-2"
        role="radiogroup"
        aria-label={t("settingsTopupAmountGroup")}
      >
        {presets.map((cents) => (
          <Button
            key={cents}
            type="button"
            role="radio"
            aria-checked={selected === cents}
            variant={selected === cents ? "default" : "outline"}
            size="sm"
            onClick={() => setSelected(cents)}
          >
            {formatMoney(cents, credit.currency)}
          </Button>
        ))}
        <Button
          type="button"
          role="radio"
          aria-checked={selected === "custom"}
          variant={selected === "custom" ? "default" : "outline"}
          size="sm"
          onClick={() => setSelected("custom")}
        >
          {t("settingsTopupOtherAmount")}
        </Button>
      </div>
      {selected === "custom" && (
        <label className="flex flex-col gap-1 text-xs text-[var(--color-text-muted)]">
          {t("settingsTopupAmountLabel", {
            currency: credit.currency,
            min,
            max,
          })}
          <Input
            inputMode="decimal"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder={(credit.topup_min_cents / 100).toFixed(2)}
            aria-label={t("settingsTopupAmountInput", {
              currency: credit.currency,
            })}
          />
        </label>
      )}
      {selected === "custom" && custom.trim() !== "" && !valid && (
        <div className="text-xs text-red-700">
          {t("settingsTopupAmountOutOfRange", { min, max })}
        </div>
      )}
      {error && (
        <div className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}
      <Button type="button" onClick={start} disabled={!valid || busy}>
        {busy
          ? t("settingsTopupOpening")
          : valid && amount !== null
            ? t("settingsTopupButtonAmount", {
                amount: formatMoney(amount, credit.currency),
              })
            : t("settingsTopupButton")}
      </Button>
      <p className="text-xs text-[var(--color-text-muted)]">
        {t("settingsTopupFootnote")}
      </p>
    </div>
  );
}
