import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import type { MeResponse } from "@/auth/types";
import { getPublicConfig } from "@/auth/config";
import { signOut } from "@/auth/signOut";
import { BASE_SCOPE } from "@/auth/oidcScope";
import { signupRedirect } from "@/auth/signupRedirect";
import { rememberPostLoginRedirect } from "@/auth/postLoginRedirect";
import { appUrl, withBase } from "@/lib/basePath";
import { product } from "@/lib/runtimeConfig";
import { t, withNodes } from "@/i18n";

interface InvitePreview {
  email: string;
  company_name: string;
  inviter_name: string | null;
  product_name: string;
  expired: boolean;
}

export default function AcceptInvite() {
  const { token } = useParams<{ token: string }>();
  const auth = useAuth();
  const api = useApiClient();
  const qc = useQueryClient();
  const [mismatchErr, setMismatchErr] = useState<string | null>(null);
  const claimName = auth.user?.profile?.name?.toString().trim() ?? "";
  const [enteredName, setEnteredName] = useState("");

  const preview = useQuery<InvitePreview, ApiError>({
    queryKey: ["invitePreview", token],
    queryFn: () => api.get<InvitePreview>(`/api/invites/${token}/preview`),
    enabled: !!token,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
  const company = preview.data?.company_name;

  const mutation = useMutation<MeResponse, ApiError, string>({
    mutationFn: async (userName: string) => {
      const id_token = auth.user?.id_token;
      if (!id_token || !token) throw new Error("missing token");
      return api.post<MeResponse>("/api/invites/accept", {
        token,
        id_token,
        user_name: userName || null,
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["me"] });
      window.location.replace(withBase("/"));
    },
    onError: (e) => {
      if (e.status === 403 && /different email/i.test(e.detail ?? "")) {
        setMismatchErr(e.detail ?? t("accountInviteWrongEmail"));
      }
    },
  });

  useEffect(() => {
    if (
      auth.isAuthenticated &&
      claimName &&
      !mutation.isPending &&
      !mutation.isSuccess &&
      !mutation.isError &&
      token
    ) {
      mutation.mutate(claimName);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.isAuthenticated]);

  const needsName = auth.isAuthenticated && !claimName;

  const handleContinue = () => {
    if (!token) return;
    // Back to this page after the sign-in, which accepts by the token.
    rememberPostLoginRedirect(`/invite/${token}`);
    const email = preview.data?.email;
    const cfg = getPublicConfig();
    if (cfg) {
      void signupRedirect(
        cfg,
        email ? { login_hint: email, invitee: true } : { invitee: true },
      );
      return;
    }
    const extraQueryParams: Record<string, string> = { screen_hint: "signup" };
    if (email) extraQueryParams.login_hint = email;
    void auth.signinRedirect({ extraQueryParams, scope: BASE_SCOPE });
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = enteredName.trim();
    if (!name || mutation.isPending) return;
    mutation.mutate(name);
  };

  const handleSignOutAndRetry = async () => {
    await signOut(auth, appUrl(`/invite/${token}`));
  };

  const brand = product().name;

  return (
    <div className="mx-auto max-w-md p-8">
      <div className="flex items-center gap-2 text-neutral-900">
        <span className="grid h-6 w-6 place-items-center rounded-md bg-indigo-600 text-sm font-bold text-white">
          {brand.charAt(0)}
        </span>
        <span dir="auto" className="font-medium tracking-tight">
          {brand}
        </span>
      </div>

      {}
      {mismatchErr ? (
        <div className="mt-5 space-y-3">
          <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
            {mismatchErr}
          </div>
          <p className="text-sm text-neutral-600">
            {withNodes(t("accountInviteSignedInAs"), {
              email: (
                <strong>
                  {auth.user?.profile?.email?.toString() ??
                    t("accountInviteYourAccount")}
                </strong>
              ),
            })}
          </p>
          <button
            type="button"
            onClick={handleSignOutAndRetry}
            className="w-full rounded bg-neutral-900 px-3 py-2 text-sm font-medium text-white"
          >
            {t("accountInviteSignOutRetry")}
          </button>
        </div>
      ) : needsName ? (
        <>
          <h1 className="mt-5 text-2xl font-medium text-neutral-900">
            {t("accountInviteAskName")}
          </h1>
          {!mutation.isPending && !mutation.isSuccess && (
            <form className="mt-4 space-y-3" onSubmit={handleNameSubmit}>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">
                  {t("accountYourName")}
                </span>
                <input
                  data-testid="invite-name-input"
                  type="text"
                  value={enteredName}
                  onChange={(e) => setEnteredName(e.target.value)}
                  placeholder={t("accountNamePlaceholder")}
                  maxLength={200}
                  autoComplete="name"
                  autoFocus
                  className="w-full rounded border border-neutral-300 px-3 py-2 text-[16px] sm:text-sm"
                />
                <span className="mt-1 block text-xs text-neutral-500">
                  {company
                    ? withNodes(t("accountInviteNameHelpInCompany"), {
                        company: <strong>{company}</strong>,
                      })
                    : t("accountInviteNameHelp")}
                </span>
              </label>
              <button
                type="submit"
                disabled={!enteredName.trim()}
                className="w-full rounded bg-neutral-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {company
                  ? t("accountInviteJoinCompany", { company })
                  : t("accountInviteJoinTeam")}
              </button>
            </form>
          )}
          {mutation.isPending && (
            <p className="mt-3 text-sm text-neutral-500">
              {t("accountInviteJoining")}
            </p>
          )}
        </>
      ) : auth.isAuthenticated ? (
        <p className="mt-5 text-sm text-neutral-500">
          {t("accountInviteAccepting")}
        </p>
      ) : (
        <InviteCard state={preview} onContinue={handleContinue} brand={brand} />
      )}

      {mutation.error && !mismatchErr && (
        <div className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {mutation.error.detail ?? mutation.error.message}
        </div>
      )}
    </div>
  );
}

function InviteCard({
  state,
  onContinue,
  brand,
}: {
  state: {
    isLoading: boolean;
    isError: boolean;
    data?: InvitePreview;
  };
  onContinue: () => void;
  brand: string;
}) {
  if (state.isLoading) {
    return (
      <p className="mt-5 text-sm text-neutral-500">
        {t("accountInviteLoading")}
      </p>
    );
  }
  if (state.isError || !state.data) {
    return (
      <div className="mt-5 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
        {t("accountInviteInvalid")}
      </div>
    );
  }

  const { inviter_name, company_name, email, expired } = state.data;
  const inviter = inviter_name ?? t("accountInviteYourTeammate");

  if (expired) {
    return (
      <div className="mt-5 space-y-2">
        <h1 className="text-xl font-medium text-neutral-900">
          {t("accountInviteExpiredTitle")}
        </h1>
        <p className="text-sm text-neutral-600">
          {withNodes(t("accountInviteExpiredBody"), {
            inviter: <bdi>{inviter}</bdi>,
            company: (
              <strong>
                <bdi>{company_name}</bdi>
              </strong>
            ),
          })}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-5 space-y-4">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-indigo-600 text-sm font-bold text-white">
          {inviter.charAt(0).toUpperCase()}
        </span>
        <p className="text-sm text-neutral-600">
          {withNodes(t("accountInviteInvitedYou"), {
            inviter: (
              <strong className="text-neutral-900">
                <bdi>{inviter}</bdi>
              </strong>
            ),
            br: <br />,
            company: (
              <strong className="text-neutral-900">
                <bdi>{company_name}</bdi>
              </strong>
            ),
            brand: <bdi>{brand}</bdi>,
          })}
        </p>
      </div>

      <p className="text-sm text-neutral-600">{t("accountInviteOneStep")}</p>

      <div className="flex flex-col gap-1 rounded-lg bg-indigo-50 px-3 py-2">
        <span className="text-caption font-medium uppercase tracking-wide text-neutral-500">
          {t("accountInviteJoinAs")}
        </span>
        <span className="font-mono text-sm text-indigo-700">{email}</span>
      </div>

      <button
        type="button"
        data-testid="invite-continue"
        onClick={onContinue}
        className="w-full rounded bg-neutral-900 px-3 py-2 text-sm font-medium text-white"
      >
        {t("accountInviteContinue")}
      </button>

      <p className="text-xs text-neutral-500">
        {withNodes(t("accountInviteUseExactAddress"), {
          address: <strong>{t("accountInviteThisExactAddress")}</strong>,
        })}
      </p>
    </div>
  );
}
