import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import type { CompanyMember } from "@/types";
import Avatar from "@/components/Avatar";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Select";
import { t, withNodes } from "@/i18n";

const MEMBERS_KEY = ["company-members"];

function displayName(m: CompanyMember): string {
  return m.name ?? m.email.split("@")[0] ?? m.email;
}

function roleLabel(role: string): string {
  if (role === "admin") return t("settingsRoleAdmin");
  if (role === "member") return t("settingsRoleMember");
  return role;
}

function RemoveTitle({ name }: { name: string }) {
  return withNodes(t("settingsTeamRemoveTitle"), { name: <bdi>{name}</bdi> });
}

export default function TeamPanel({
  currentUserId,
  isAdmin,
}: {
  currentUserId: string;
  isAdmin: boolean;
}) {
  const api = useApiClient();
  const qc = useQueryClient();
  const [toRemove, setToRemove] = useState<CompanyMember | null>(null);

  const membersQuery = useQuery<CompanyMember[], ApiError>({
    queryKey: MEMBERS_KEY,
    queryFn: () => api.get<CompanyMember[]>("/api/tenants/members"),
  });

  const invalidate = () => void qc.invalidateQueries({ queryKey: MEMBERS_KEY });

  const roleMutation = useMutation<
    CompanyMember,
    ApiError,
    { userId: string; role: string }
  >({
    mutationFn: ({ userId, role }) =>
      api.patch<CompanyMember>(`/api/tenants/members/${userId}`, { role }),
    onSuccess: invalidate,
  });

  const removeMutation = useMutation<unknown, ApiError, string>({
    mutationFn: (userId) => api.del(`/api/tenants/members/${userId}`),
    onSuccess: () => {
      setToRemove(null);
      invalidate();
    },
  });

  if (membersQuery.isLoading) {
    return (
      <p className="text-sm text-[var(--color-text-muted)]">
        {t("settingsTeamLoading")}
      </p>
    );
  }
  if (membersQuery.isError || !membersQuery.data) {
    return (
      <p className="text-sm text-red-600">{t("settingsTeamLoadFailed")}</p>
    );
  }

  const members = membersQuery.data;

  return (
    <div className="space-y-2">
      {(roleMutation.error || removeMutation.error) && (
        <p className="text-xs text-red-600">
          {roleMutation.error?.detail ??
            removeMutation.error?.detail ??
            t("settingsGenericError")}
        </p>
      )}

      <ul className="divide-y divide-[var(--color-border)] rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]">
        {members.map((m) => {
          const isSelf = m.id === currentUserId;
          const canManage = isAdmin && !isSelf;
          return (
            <li
              key={m.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar
                  userId={m.id}
                  name={displayName(m)}
                  avatarKind={m.avatar_kind}
                  avatarColor={m.avatar_color}
                  avatarPreset={m.avatar_preset}
                  size={28}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    <bdi>{displayName(m)}</bdi>
                    {isSelf && (
                      <span className="ms-1 text-xs text-[var(--color-text-muted)]">
                        {t("settingsTeamYouSuffix")}
                      </span>
                    )}
                  </p>
                  <p className="truncate text-xs text-[var(--color-text-muted)]">
                    {m.email}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {canManage ? (
                  <Select
                    aria-label={t("settingsTeamRoleFor", {
                      name: displayName(m),
                    })}
                    className="h-8 w-28 text-xs"
                    value={m.role}
                    disabled={roleMutation.isPending}
                    onChange={(e) =>
                      roleMutation.mutate({
                        userId: m.id,
                        role: e.target.value,
                      })
                    }
                  >
                    <option value="admin">{t("settingsRoleAdmin")}</option>
                    <option value="member">{t("settingsRoleMember")}</option>
                  </Select>
                ) : (
                  <span className="w-28 text-end text-xs capitalize text-[var(--color-text-muted)]">
                    {roleLabel(m.role)}
                  </span>
                )}

                {canManage && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                    onClick={() => {
                      removeMutation.reset();
                      setToRemove(m);
                    }}
                  >
                    {t("settingsRemove")}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog
        open={toRemove !== null}
        onOpenChange={(open) => {
          if (!open) setToRemove(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              <RemoveTitle
                name={
                  toRemove
                    ? displayName(toRemove)
                    : t("settingsTeamMemberFallback")
                }
              />
            </DialogTitle>
            <DialogDescription>
              {t("settingsTeamRemoveDescription")}
            </DialogDescription>
          </DialogHeader>
          {removeMutation.error && (
            <p className="text-xs text-red-600">
              {removeMutation.error.detail ?? t("settingsTeamRemoveFailed")}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setToRemove(null)}>
              {t("settingsCancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={removeMutation.isPending}
              onClick={() => {
                if (toRemove) removeMutation.mutate(toRemove.id);
              }}
            >
              {removeMutation.isPending
                ? t("settingsTeamRemoving")
                : t("settingsRemove")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
