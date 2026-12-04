import { useMutation } from "@tanstack/react-query";
import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { customAmountCents } from "@/components/credit/topupInput";
import { t } from "@/i18n";
import { formatMoney } from "@/lib/formatMoney";

import { teamName } from "./promoTeamName";
import type { ApiError } from "@/api/client";
import type {
  PromoGrantRequest,
  PromoGrantWrite,
  ProviderClient,
  ProviderTenantRow,
} from "./providerApi";

function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

export function PromoGiveCreditForm({
  tenant,
  currency,
  client,
  disabled,
  onGiven,
}: {
  tenant: ProviderTenantRow;
  currency: string;
  client: ProviderClient;
  disabled: boolean;
  onGiven: (result: PromoGrantWrite) => void;
}) {
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  // One key per attempt: a retry of the same attempt (a lost response, a
  // double click) cannot add the credit twice; a new attempt gets a new key.
  const [attemptKey, setAttemptKey] = useState(newIdempotencyKey);

  const cents = customAmountCents(amount);
  const amountId = useId();
  const referenceId = useId();
  const noteId = useId();

  const give = useMutation<PromoGrantWrite, ApiError, PromoGrantRequest>({
    mutationFn: (body) => client.grantPromo(tenant.company_id, body),
    onSuccess: (result) => {
      setAmount("");
      setReference("");
      setNote("");
      setAttemptKey(newIdempotencyKey());
      onGiven(result);
    },
  });

  return (
    <form
      className="mt-2 space-y-2"
      aria-label={t("consolePromoGiveFormLabel", { team: teamName(tenant) })}
      onSubmit={(e) => {
        e.preventDefault();
        if (cents === null || !reference.trim()) return;
        give.mutate({
          amount_cents: cents,
          currency,
          reference: reference.trim(),
          note: note.trim() || null,
          idempotency_key: attemptKey,
        });
      }}
    >
      <div className="flex flex-wrap gap-2">
        <label className="block" htmlFor={amountId}>
          <span className="text-xs font-medium">
            {t("consolePromoAmountLabel", { currency })}
          </span>
          <Input
            id={amountId}
            aria-label={t("consolePromoAmount")}
            inputMode="decimal"
            className="mt-1 w-32"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="25.00"
          />
        </label>
        <label className="block min-w-0 flex-1" htmlFor={referenceId}>
          <span className="text-xs font-medium">
            {t("consolePromoReference")}
          </span>
          <Input
            id={referenceId}
            aria-label={t("consolePromoReference")}
            className="mt-1 w-full"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder={t("consolePromoReferencePlaceholder")}
            maxLength={200}
          />
        </label>
      </div>
      <label className="block" htmlFor={noteId}>
        <span className="text-xs font-medium">
          {t("consolePromoNoteLabel")}
        </span>
        <Input
          id={noteId}
          aria-label={t("consolePromoNote")}
          className="mt-1 w-full"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={2000}
        />
      </label>
      {amount.trim() !== "" && cents === null && (
        <p className="text-xs text-red-600">{t("consolePromoAmountInvalid")}</p>
      )}
      {give.isError && (
        <p role="alert" className="text-xs text-red-600">
          {t("consolePromoGiveFailed", {
            detail: give.error.detail ?? give.error.message,
          })}
        </p>
      )}
      <Button
        type="submit"
        size="sm"
        disabled={
          disabled || give.isPending || cents === null || !reference.trim()
        }
      >
        {give.isPending
          ? t("consolePromoAdding")
          : cents === null
            ? t("consolePromoGive")
            : t("consolePromoGiveAmount", {
                amount: formatMoney(cents, currency),
              })}
      </Button>
    </form>
  );
}
