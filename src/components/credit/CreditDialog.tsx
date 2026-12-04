import { t } from "@/i18n";
import { useMe } from "@/auth/useMe";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";

import { CreditSummary } from "./CreditSummary";
import { Topup } from "./Topup";
import type { Credit } from "./useCredit";

interface Props {
  credit: Credit;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Opened from the account menu; every member sees the balance, only admins top up.
export default function CreditDialog({ credit, open, onOpenChange }: Props) {
  const me = useMe();
  const company = me.data?.role === "admin" ? me.data.company : null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xs sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("teamCredit")}</DialogTitle>
          <DialogDescription>
            {t("settingsCreditDialogDescription")}
          </DialogDescription>
        </DialogHeader>
        <CreditSummary credit={credit} />
        {company ? (
          <Topup credit={credit} tenantId={company.id} />
        ) : (
          <p
            className="text-xs text-[var(--color-text-muted)]"
            data-testid="credit-ask-admin"
          >
            {t("settingsCreditAskAdmin")}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
