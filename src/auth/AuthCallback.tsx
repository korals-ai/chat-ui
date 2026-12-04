import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useQueryClient } from "@tanstack/react-query";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import {
  ensureCompany,
  pendingInvitesOf,
  phoneRefusalOf,
} from "@/auth/authActions";
import { isInvitePath, takePostLoginRedirect } from "@/auth/postLoginRedirect";
import { t } from "@/i18n";
import { logger } from "@/lib/log";

const log = logger("auth");

export default function AuthCallback() {
  const auth = useAuth();
  const navigate = useNavigate();
  const api = useApiClient();
  const qc = useQueryClient();
  const ran = useRef(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (auth.isLoading || auth.activeNavigator) return;
    if (auth.error) {
      log.error("OIDC error:", auth.error);
      return;
    }
    if (!auth.isAuthenticated) return;
    if (ran.current) return;
    ran.current = true;

    (async () => {
      const id_token = auth.user?.id_token;
      const next = takePostLoginRedirect();

      // A sign-in started from an invite's page goes back there, which
      // accepts it by its link's token: no sign-up first. In any other tab
      // (Keycloak's verify-email link opens one) the sign-up below is
      // refused with the invite (pending_invites) and the workspace offers it.
      if (isInvitePath(next)) {
        navigate(next, { replace: true });
        return;
      }

      try {
        await ensureCompany(api, id_token);
        await qc.invalidateQueries({ queryKey: ["me"] });
        navigate(next, { replace: true });
      } catch (e) {
        if (phoneRefusalOf(e) || pendingInvitesOf(e)) {
          // The workspace asks for the number (PhoneStepDialog), or offers
          // the invite to join (PendingInviteDialog): it runs the sign-up
          // again while the account has no company.
          navigate(next, { replace: true });
          return;
        }
        const apiErr = e as ApiError;
        setErr(
          apiErr.detail ?? apiErr.message ?? t("accountSomethingWentWrong"),
        );
      }
    })();
  }, [
    auth.isLoading,
    auth.activeNavigator,
    auth.error,
    auth.isAuthenticated,
    auth.user,
    api,
    qc,
    navigate,
  ]);

  if (auth.error) {
    return (
      <div className="p-8 text-sm">
        <div className="font-medium">{t("accountSignInFailed")}</div>
        <div className="mt-1 text-neutral-500">{auth.error.message}</div>
        <Navigate to="/" replace />
      </div>
    );
  }
  if (err) {
    return (
      <div className="mx-auto max-w-md p-8 text-sm">
        <div className="font-medium">{t("accountRegistrationFailed")}</div>
        <div className="mt-1 rounded bg-red-50 px-3 py-2 text-red-700">
          {err}
        </div>
        <button
          className="mt-4 rounded border px-3 py-1 text-xs"
          onClick={() => navigate("/", { replace: true })}
        >
          {t("accountBackToStart")}
        </button>
      </div>
    );
  }
  return (
    <div className="p-8 text-sm text-neutral-500">
      {t("accountCompletingSignIn")}
    </div>
  );
}
