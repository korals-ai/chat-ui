// Platform staff: grant by email (the person need not have signed in yet),
// revoke (never the last one; identity refuses it).
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ApiError } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

import type { StaffMember } from "./staffApi";
import { fieldClass } from "./staffForm";
import { ErrorText, Field, StaffSection } from "./staffUi";
import { useStaffClient } from "./useStaffClient";

const staffKey = ["staff", "members"] as const;

export function StaffListPage() {
  const client = useStaffClient();
  const qc = useQueryClient();
  const members = useQuery<StaffMember[], ApiError>({
    queryKey: staffKey,
    queryFn: () => client.listStaff(),
    retry: false,
  });
  const refresh = () => void qc.invalidateQueries({ queryKey: staffKey });
  const grant = useMutation<StaffMember, ApiError, string>({
    mutationFn: (email) => client.grantStaff(email),
    onSuccess: refresh,
  });
  const revoke = useMutation<void, ApiError, string>({
    mutationFn: (id) => client.revokeStaff(id),
    onSuccess: () => {
      setConfirm(null);
      refresh();
    },
  });
  const [email, setEmail] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const busy = grant.isPending || revoke.isPending;

  return (
    <>
      <h1 className="text-lg font-medium">{t("staffListTitle")}</h1>
      <StaffSection title={t("staffListMembers")} intro={t("staffListIntro")}>
        <ErrorText error={members.error} />
        {members.data && (
          <ul className="mt-3 divide-y divide-[var(--color-border)] text-xs">
            {members.data.map((m) => (
              <li
                key={m.person_id}
                data-testid={`staff-member-${m.email}`}
                className="flex flex-wrap items-center justify-between gap-2 py-1.5"
              >
                <span className="min-w-0">
                  <span dir="ltr">{m.email}</span>
                  <span className="ms-2 text-caption text-[var(--color-text-muted)]">
                    {t("staffListGrantedBy", {
                      by: m.granted_by,
                      when: new Date(m.created_at).toLocaleDateString(),
                    })}
                  </span>
                </span>
                {confirm === m.person_id ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={busy}
                    onClick={() => revoke.mutate(m.person_id)}
                  >
                    {t("staffListConfirmRevoke")}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => setConfirm(m.person_id)}
                  >
                    {t("staffListRevoke")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        <ErrorText error={revoke.error} />
      </StaffSection>
      <StaffSection title={t("staffListGrantTitle")}>
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            grant.mutate(email.trim(), { onSuccess: () => setEmail("") });
          }}
        >
          <Field label={t("staffListEmail")}>
            <input
              type="email"
              dir="ltr"
              className={fieldClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>
          <Button type="submit" disabled={busy || !email.trim()}>
            {grant.isPending ? t("staffSaving") : t("staffListGrant")}
          </Button>
          <ErrorText error={grant.error} />
        </form>
      </StaffSection>
    </>
  );
}
