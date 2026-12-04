import { useMutation } from "@tanstack/react-query";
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
import { t } from "@/i18n";
import { formatMoney } from "@/lib/formatMoney";

import { teamName } from "./promoTeamName";
import type { ApiError } from "@/api/client";
import type {
  PromoGrant,
  PromoGrantWrite,
  ProviderClient,
  ProviderTenantRow,
} from "./providerApi";

export function PromoTakeBackDialog({
  grant,
  tenant,
  client,
  onClose,
  onDone,
}: {
  grant: PromoGrant | null;
  tenant: ProviderTenantRow;
  client: ProviderClient;
  onClose: () => void;
  onDone: (result: PromoGrantWrite) => void;
}) {
  const [reason, setReason] = useState("");
  const reasonId = useId();
  const reverse = useMutation<PromoGrantWrite, ApiError, PromoGrant>({
    mutationFn: (g) =>
      client.reversePromoGrant(tenant.company_id, g.id, reason.trim()),
    onSuccess: (result) => {
      setReason("");
      onDone(result);
    },
  });

  return (
    <Dialog
      open={grant !== null}
      onOpenChange={(open) => {
        if (!open && !reverse.isPending) {
          reverse.reset();
          setReason("");
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("consolePromoTakeBackTitle")}</DialogTitle>
          <DialogDescription>
            {grant &&
              t("consolePromoTakeBackBody", {
                amount: formatMoney(grant.amount_cents, grant.currency),
                reference: grant.reference,
                team: teamName(tenant),
              })}
          </DialogDescription>
        </DialogHeader>
        <label className="block" htmlFor={reasonId}>
          <span className="text-xs font-medium">{t("consolePromoReason")}</span>
          <Input
            id={reasonId}
            aria-label={t("consolePromoReason")}
            className="mt-1 w-full"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={2000}
            autoFocus
          />
        </label>
        {reverse.isError && (
          <p role="alert" className="mt-2 text-xs text-red-600">
            {t("consolePromoTakeBackFailed", {
              detail: reverse.error.detail ?? reverse.error.message,
            })}
          </p>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={reverse.isPending}
            onClick={() => {
              reverse.reset();
              setReason("");
              onClose();
            }}
          >
            {t("consoleCancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={reverse.isPending || !reason.trim() || grant === null}
            onClick={() => {
              if (grant) reverse.mutate(grant);
            }}
          >
            {reverse.isPending
              ? t("consolePromoTakingBack")
              : t("consolePromoTakeBackConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
