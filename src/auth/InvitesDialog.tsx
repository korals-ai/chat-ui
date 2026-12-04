import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useApiClient, type ApiError } from "@/auth/apiClient";
import type { UserRole } from "@/auth/types";
import { t } from "@/i18n";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
}

export default function InvitesDialog({
  open,
  onOpenChange,
  companyId,
}: Props) {
  const api = useApiClient();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("member");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const mutation = useMutation<unknown, ApiError>({
    mutationFn: () =>
      api.post(`/api/tenants/${companyId}/invites`, { email, role }),
    onSuccess: () => {
      setSuccessMessage(t("accountInvitesSent", { email }));
      setEmail("");
      setRole("member");
      void qc.invalidateQueries({ queryKey: ["invites", companyId] });
    },
  });

  const close = () => {
    mutation.reset();
    setSuccessMessage(null);
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => (v ? onOpenChange(true) : close())}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("accountInvitesTitle")}</DialogTitle>
          <DialogDescription>
            {t("accountInvitesDescription")}
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4 pt-2"
          onSubmit={(e) => {
            e.preventDefault();
            setSuccessMessage(null);
            if (!mutation.isPending && email.trim()) mutation.mutate();
          }}
        >
          <label className="block" htmlFor="invite-email">
            <span className="text-xs font-medium">
              {t("accountInvitesEmail")}
            </span>
            <Input
              id="invite-email"
              type="email"
              className="mt-1 w-full"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder={t("accountInvitesEmailPlaceholder")}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium">
              {t("accountInvitesRole")}
            </span>
            <select
              className="mt-1 h-9 w-full rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-sm"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
            >
              <option value="member">{t("accountRoleMember")}</option>
              <option value="admin">{t("accountRoleAdmin")}</option>
            </select>
          </label>

          {successMessage && (
            <div className="rounded bg-green-50 px-3 py-2 text-xs text-green-700 dark:bg-green-950/40 dark:text-green-300">
              {successMessage}
            </div>
          )}
          {mutation.error && (
            <div className="rounded bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {mutation.error.detail ?? mutation.error.message}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={close}>
              {t("accountClose")}
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending || !email.trim()}
            >
              {mutation.isPending
                ? t("sendingFirstMessage")
                : t("accountInvitesSend")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
