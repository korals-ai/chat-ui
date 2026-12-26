import { useState } from "react";
import { useAuth } from "react-oidc-context";
import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { useApiClient, type ApiError } from "@/auth/apiClient";
import { publicConfig } from "@/auth/config";
import { signOut } from "@/auth/signOut";
import { t, withNodes } from "@/i18n";
import { appUrl, withBase } from "@/lib/basePath";

const TERMS_URL = "/terms";
const PRIVACY_URL = "/privacy";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CompanyDetailsDialog({ open, onOpenChange }: Props) {
  const auth = useAuth();
  const api = useApiClient();
  const qc = useQueryClient();

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [fullPermission, setFullPermission] = useState(true);
  const [userName, setUserName] = useState(
    () => auth.user?.profile?.name?.toString().trim() ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const canSave = termsAccepted && userName.trim().length > 0 && !saving;

  const handleSignOut = () => signOut(auth, appUrl("/"));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setErr(null);
    try {
      await api.patch("/api/tenants/me", {
        terms_version: publicConfig().terms_version,
        agent_full_permission: fullPermission,
        user_name: userName.trim(),
      });
      await qc.invalidateQueries({ queryKey: ["me"] });
      onOpenChange(false);
    } catch (e2) {
      const apiErr = e2 as ApiError;
      setErr(apiErr.detail ?? apiErr.message ?? t("accountCompanySaveFailed"));
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        className="max-w-xs sm:max-w-md"
        hideClose
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <button
          type="button"
          onClick={handleSignOut}
          aria-label={t("accountSignOut")}
          title={t("accountSignOut")}
          className="absolute end-3 top-3 rounded-md p-1 text-[var(--color-text-dim)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
        >
          <X className="h-4 w-4" />
        </button>
        <DialogHeader>
          <DialogTitle>{t("accountCompanyTitle")}</DialogTitle>
          <DialogDescription>
            {t("accountCompanyDescription")}
          </DialogDescription>
        </DialogHeader>
        <form className="mt-2 space-y-3" onSubmit={handleSave}>
          <label className="block text-xs text-[var(--color-text)]">
            <span className="mb-1 block font-medium">
              {t("accountYourName")}
            </span>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder={t("accountNamePlaceholder")}
              maxLength={200}
              autoComplete="name"
              className="w-full rounded border border-[var(--color-border)] bg-transparent px-3 py-2 text-[16px] sm:text-sm"
            />
            <span className="mt-1 block text-[var(--color-text-dim)]">
              {t("accountCompanyNameHelp")}
            </span>
          </label>
          <label className="flex items-start gap-2 pt-1 text-xs text-[var(--color-text)]">
            <input
              type="checkbox"
              className="mt-0.5 shrink-0"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              aria-describedby="terms-blurb"
            />
            <span id="terms-blurb">
              {withNodes(t("accountCompanyAgreeTerms"), {
                terms: (
                  <a
                    href={withBase(TERMS_URL)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:no-underline"
                  >
                    {t("accountTermsOfService")}
                  </a>
                ),
                privacy: (
                  <a
                    href={withBase(PRIVACY_URL)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:no-underline"
                  >
                    {t("accountPrivacyPolicy")}
                  </a>
                ),
              })}
            </span>
          </label>
          <label className="flex items-start gap-2 text-xs text-[var(--color-text)]">
            <input
              type="checkbox"
              className="mt-0.5 shrink-0"
              checked={fullPermission}
              onChange={(e) => setFullPermission(e.target.checked)}
              aria-describedby="full-permission-hint"
            />
            <span>
              {t("accountCompanyActWithoutAsking")}
              <span
                id="full-permission-hint"
                className="mt-0.5 block text-[var(--color-text-dim)]"
              >
                {t("accountCompanyActWithoutAskingHint")}
              </span>
            </span>
          </label>
          {err && (
            <div className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
              {err}
            </div>
          )}
          <div className="pt-1">
            <Button type="submit" className="w-full" disabled={!canSave}>
              {saving ? t("accountSaving") : t("accountCompanyAgreeContinue")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
