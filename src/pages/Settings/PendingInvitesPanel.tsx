import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import type { CompanyInvite } from "@/types";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

function invitedAs(role: string): string {
  if (role === "admin") return t("settingsInvitedAsAdmin");
  if (role === "member") return t("settingsInvitedAsMember");
  return t("settingsInvitedAs", { role });
}

export default function PendingInvitesPanel({
  companyId,
}: {
  companyId: string;
}) {
  const api = useApiClient();
  const qc = useQueryClient();
  const key = ["invites", companyId];

  const invitesQuery = useQuery<CompanyInvite[], ApiError>({
    queryKey: key,
    queryFn: () =>
      api.get<CompanyInvite[]>(`/api/tenants/${companyId}/invites`),
  });

  const revoke = useMutation<unknown, ApiError, string>({
    mutationFn: (inviteId) =>
      api.del(`/api/tenants/${companyId}/invites/${inviteId}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: key }),
  });

  if (invitesQuery.isLoading) {
    return (
      <p className="text-sm text-[var(--color-text-muted)]">
        {t("settingsInvitesLoading")}
      </p>
    );
  }
  if (invitesQuery.isError || !invitesQuery.data) {
    return (
      <p className="text-sm text-red-600">{t("settingsInvitesLoadFailed")}</p>
    );
  }

  const invites = invitesQuery.data;
  if (invites.length === 0) {
    return (
      <p className="text-xs text-[var(--color-text-muted)]">
        {t("settingsInvitesNone")}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {revoke.error && (
        <p className="text-xs text-red-600">
          {revoke.error.detail ?? t("settingsInviteRevokeFailed")}
        </p>
      )}
      <ul className="divide-y divide-[var(--color-border)] rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]">
        {invites.map((inv) => (
          <li
            key={inv.id}
            className="flex items-center justify-between gap-3 px-4 py-3"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{inv.email}</p>
              <p className="truncate text-xs text-[var(--color-text-muted)]">
                {invitedAs(inv.role)}
                {inv.expired && (
                  <span className="ms-2 rounded-full bg-amber-100 px-1.5 py-0.5 text-caption font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                    {t("settingsInviteExpired")}
                  </span>
                )}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
              disabled={revoke.isPending}
              onClick={() => revoke.mutate(inv.id)}
            >
              {t("settingsInviteRevoke")}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
