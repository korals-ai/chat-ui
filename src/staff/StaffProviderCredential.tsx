// The provider's API credential (X-Provider-Key): minted once and shown
// once, for the provider's machine calls (/api/provider).
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ApiError } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

import type { CredentialStatus, MintedCredential } from "./staffApi";
import { ErrorText, StaffSection } from "./staffUi";
import { useStaffClient } from "./useStaffClient";

export function StaffProviderCredential({ slug }: { slug: string }) {
  const client = useStaffClient();
  const qc = useQueryClient();
  const key = ["staff", "credential", slug] as const;
  const [minted, setMinted] = useState<MintedCredential | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const status = useQuery<CredentialStatus, ApiError>({
    queryKey: key,
    queryFn: () => client.credential(slug),
    retry: false,
  });
  const mint = useMutation<MintedCredential, ApiError, void>({
    mutationFn: () => client.mintCredential(slug, null),
    onSuccess: (m) => {
      setMinted(m);
      void qc.invalidateQueries({ queryKey: key });
    },
  });
  const revoke = useMutation<void, ApiError, void>({
    mutationFn: () => client.revokeCredential(slug),
    onSuccess: () => {
      setMinted(null);
      setConfirmRevoke(false);
      void qc.invalidateQueries({ queryKey: key });
    },
  });
  const busy = mint.isPending || revoke.isPending;

  return (
    <StaffSection
      title={t("staffCredentialTitle")}
      intro={t("staffCredentialIntro")}
    >
      <ErrorText error={status.error} />
      {minted && (
        <div className="mt-3">
          <code
            data-testid="staff-minted-key"
            dir="ltr"
            className="block break-all rounded bg-[var(--color-surface-2)] p-2 text-xs"
          >
            {minted.key}
          </code>
          <p className="mt-1 text-caption text-[var(--color-text-muted)]">
            {t("staffCredentialShownOnce")}
          </p>
        </div>
      )}
      {!minted && status.data && (
        <p className="mt-3 text-xs">
          {status.data.has_active
            ? t("staffCredentialActive", {
                when: status.data.created_at
                  ? new Date(status.data.created_at).toLocaleString()
                  : "",
              })
            : t("staffCredentialNone")}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={busy}
          onClick={() => mint.mutate()}
        >
          {mint.isPending ? t("staffSaving") : t("staffCredentialMint")}
        </Button>
        {status.data?.has_active &&
          (confirmRevoke ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={busy}
              onClick={() => revoke.mutate()}
            >
              {t("staffCredentialConfirmRevoke")}
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => setConfirmRevoke(true)}
            >
              {t("staffCredentialRevoke")}
            </Button>
          ))}
      </div>
      <ErrorText error={mint.error ?? revoke.error} />
    </StaffSection>
  );
}
