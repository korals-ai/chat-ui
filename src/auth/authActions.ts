import { useCallback } from "react";
import { useAuth } from "react-oidc-context";

import type { components } from "@/api/generated/identity";
import { type ApiClient, type ApiError } from "@/auth/apiClient";
import { getPublicConfig } from "@/auth/config";
import { fetchMe } from "@/auth/fetchMe";
import { framedByAnotherSite, openSignInTab } from "@/auth/signInTab";
import { signupRedirect } from "@/auth/signupRedirect";
import { keepLandingDraft } from "@/lib/keptLandingDraft";

/** A phone platform's sign-up refusals (POST /api/tenants detail.code). */
export type PhoneRefusal =
  | "phone_required"
  | "phone_conflict"
  | "phone_changed";

const PHONE_REFUSALS: ReadonlySet<string> = new Set<PhoneRefusal>([
  "phone_required",
  "phone_conflict",
  "phone_changed",
]);

/** The phone refusal an error carries, or null. */
export function phoneRefusalOf(e: unknown): PhoneRefusal | null {
  const code = (e as ApiError | null)?.code;
  return code && PHONE_REFUSALS.has(code) ? (code as PhoneRefusal) : null;
}

/** An invite POST /api/tenants named instead of opening a workspace. */
export type AwaitingInvite = components["schemas"]["AwaitingInvite"];

/** The invites a 409 pending_invites refusal lists, or null for any other
 * error: the caller's verified email is invited to a workspace, so they
 * choose (PendingInviteDialog): join it, or open one of their own. */
export function pendingInvitesOf(e: unknown): AwaitingInvite[] | null {
  const err = e as ApiError | null;
  if (err?.code !== "pending_invites") return null;
  const invites = err.problem?.invites;
  return Array.isArray(invites) ? (invites as AwaitingInvite[]) : [];
}

/**
 * Signs the caller up (POST /api/tenants) unless they belong to a company.
 * A 409 for a company or email already held means another tab or request
 * finished it; a phone refusal is thrown for the phone step (PhoneStep), and
 * a pending_invites refusal for the join card (PendingInviteDialog) unless
 * the person already chose a workspace of their own there
 * (`ignorePendingInvites`).
 */
export async function ensureCompany(
  api: ApiClient,
  idToken: string | undefined,
  ignorePendingInvites = false,
): Promise<void> {
  const me = await fetchMe(api);
  if (me && me.company != null) return;
  if (!idToken) return;
  try {
    await api.post(
      "/api/tenants",
      ignorePendingInvites
        ? { id_token: idToken, ignore_pending_invites: true }
        : { id_token: idToken },
    );
  } catch (e) {
    if (
      phoneRefusalOf(e) ||
      pendingInvitesOf(e) ||
      (e as ApiError).status !== 409
    )
      throw e;
  }
}

interface AuthActions {
  signIn: () => void;
  signUp: () => void;
}

export function useAuthActions(): AuthActions {
  const auth = useAuth();

  const signIn = useCallback(() => {
    if (framedByAnotherSite()) return openSignInTab();
    keepLandingDraft();
    void auth.signinRedirect({ extraQueryParams: {} });
  }, [auth]);

  const signUp = useCallback(() => {
    if (framedByAnotherSite()) return openSignInTab();
    keepLandingDraft();
    const cfg = getPublicConfig();
    if (cfg) void signupRedirect(cfg);
    else
      void auth.signinRedirect({ extraQueryParams: { screen_hint: "signup" } });
  }, [auth]);

  return { signIn, signUp };
}
