import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Elements } from "@stripe/react-stripe-js";
import {
  AddressElement,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe, type Stripe as StripeJs } from "@stripe/stripe-js";

import { useApiClient } from "@/auth/apiClient";
import { publicConfig } from "@/auth/config";
import { rememberPostLoginRedirect } from "@/auth/postLoginRedirect";
import { isRenewError, isTransientRenewError } from "@/auth/renewError";
import { framedByAnotherSite } from "@/auth/signInTab";
import { useMe } from "@/auth/useMe";
import { CreditPanel } from "@/components/credit/CreditPanel";
import {
  topupOrderFrom,
  topupReturnFrom,
} from "@/components/credit/topupInput";
import { isServicePaused, useCredit } from "@/components/credit/useCredit";
import { t, uiDir } from "@/i18n";
import { appUrl, withBase } from "@/lib/basePath";
import { leaveApp } from "@/lib/leaveApp";
import { cardAddComplete } from "./cardAddComplete";

interface SetupIntentResponse {
  client_secret: string;
  publishable_key: string | null;
}

const _stripeCache = new Map<string, Promise<StripeJs | null>>();
function stripePromise(pk: string): Promise<StripeJs | null> {
  let promise = _stripeCache.get(pk);
  if (promise === undefined) {
    promise = loadStripe(pk);
    _stripeCache.set(pk, promise);
  }
  return promise;
}

export default function BillingPage() {
  return (
    <div dir={uiDir()}>
      <BillingContent />
    </div>
  );
}

function BillingContent() {
  const auth = useAuth();
  const me = useMe();
  const credit = useCredit();
  const location = useLocation();

  if (auth.isLoading) {
    return <Centered>{t("loading")}</Centered>;
  }
  if (!auth.isAuthenticated) {
    return <SignInFirst />;
  }
  if (me.isLoading) {
    return <Centered>{t("loading")}</Centered>;
  }
  const company = me.data?.company;
  if (!company) {
    return <Navigate to="/" replace />;
  }
  if (credit.isLoading) {
    return <Centered>{t("loading")}</Centered>;
  }
  // Before the team's own billing: an empty owner balance stops everyone,
  // and nothing a member or team admin buys here reopens it.
  if (isServicePaused(credit.data)) {
    return <ServicePaused providerAdmin={!!me.data?.is_provider_admin} />;
  }
  if (me.data?.role !== "admin") {
    return <AdminOnly prepaid={!!credit.data?.prepaid} />;
  }
  if (credit.data?.prepaid) {
    return (
      <CreditPanel
        credit={credit.data}
        tenantId={company.id}
        returned={topupReturnFrom(location.search)}
        order={topupOrderFrom(location.search)}
      />
    );
  }
  if (
    company.billing_status === "active" ||
    company.billing_status === "past_due"
  ) {
    return <AlreadyConfigured companyId={company.id} />;
  }
  if (company.billing_status === "cancelled") {
    return (
      <Centered>
        <div className="text-sm">{t("settingsBillingCancelled")}</div>
      </Centered>
    );
  }

  return (
    <SetupIntentFlow
      companyId={company.id}
      publishableKey={publicConfig().stripe_publishable_key}
    />
  );
}

// The page's address is handed out by other sites and by the payment page, so
// it opens with no session, or with one that ran out. AutoRenew renews a
// stored session in place; without one the person signs in and comes back to
// this same address, the payment's result included.
function SignInFirst() {
  const { user, error, signinRedirect } = useAuth();
  const { pathname, search } = useLocation();
  const renewing = !!user && (!error || isTransientRenewError(error));
  // The sign-in page refuses a frame, and a sign-in that could not start is
  // not asked for again: the workspace offers its own way in.
  const home =
    framedByAnotherSite() || (!renewing && !!error && !isRenewError(error));
  const signIn = !renewing && !home;

  const asked = useRef(false);
  useEffect(() => {
    if (!signIn || asked.current) return;
    asked.current = true;
    rememberPostLoginRedirect(`${pathname}${search}`);
    // Replaced, so Back from the sign-in page does not land here and sign in
    // again.
    void signinRedirect({ redirectMethod: "replace" });
  }, [signIn, pathname, search, signinRedirect]);

  if (home) return <Navigate to="/" replace />;
  return <Centered>{t("loading")}</Centered>;
}

function SetupIntentFlow({
  companyId,
  publishableKey,
}: {
  companyId: string;
  publishableKey: string;
}) {
  const api = useApiClient();
  const setupIntent = useQuery<SetupIntentResponse>({
    queryKey: ["setup-intent", companyId],
    queryFn: () =>
      api.post<SetupIntentResponse>(
        `/api/billing/tenants/${companyId}/setup-intent`,
        {},
      ),
    staleTime: 60 * 60_000,
  });

  const stripe = useMemo(() => stripePromise(publishableKey), [publishableKey]);

  if (setupIntent.isLoading)
    return <Centered>{t("settingsBillingPreparingForm")}</Centered>;
  if (setupIntent.error || !setupIntent.data) {
    return (
      <Centered>
        <div className="space-y-2 text-sm">
          <div className="font-medium text-red-700">
            {t("settingsBillingPrepareFailed")}
          </div>
          <div className="text-neutral-600">
            {(setupIntent.error as Error | null)?.message ??
              t("settingsBillingUnknownError")}
          </div>
          <button
            type="button"
            className="rounded border px-3 py-1 text-xs"
            onClick={() => setupIntent.refetch()}
          >
            {t("settingsBillingTryAgain")}
          </button>
        </div>
      </Centered>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-4 p-8">
      <header>
        <h1 className="text-lg font-medium">
          {t("settingsBillingAddPaymentMethod")}
        </h1>
        <p className="mt-1 text-xs text-neutral-600">
          {t("settingsBillingAddPaymentMethodIntro")}
        </p>
      </header>
      <Elements
        stripe={stripe}
        options={{
          clientSecret: setupIntent.data.client_secret,
          appearance: { theme: "stripe" },
        }}
      >
        <CardForm />
      </Elements>
    </div>
  );
}

function CardForm() {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const me = useMe();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [pollTimedOut, setPollTimedOut] = useState(false);

  const POLL_INTERVAL_MS = 1500;
  const POLL_MAX_ATTEMPTS = 20;
  const pollHandle = useRef<number | null>(null);
  useEffect(() => {
    if (!confirmed) return;
    let attempts = 0;
    function tick() {
      attempts += 1;
      qc.invalidateQueries({ queryKey: ["me"] });
      if (attempts >= POLL_MAX_ATTEMPTS) {
        setPollTimedOut(true);
        return;
      }
      pollHandle.current = window.setTimeout(tick, POLL_INTERVAL_MS);
    }
    tick();
    return () => {
      if (pollHandle.current !== null) window.clearTimeout(pollHandle.current);
    };
  }, [confirmed, qc]);

  useEffect(() => {
    if (!confirmed) return;
    if (cardAddComplete(me.data?.company)) {
      navigate("/", { replace: true });
    }
  }, [confirmed, me.data?.company, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setError(null);
    try {
      const { error: stripeErr } = await stripe.confirmSetup({
        elements,
        confirmParams: {
          return_url: appUrl("/billing"),
        },
        redirect: "if_required",
      });
      if (stripeErr) {
        setError(stripeErr.message ?? t("settingsBillingCardSaveFailed"));
        setSubmitting(false);
        return;
      }
      setConfirmed(true);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  if (confirmed && pollTimedOut) {
    return (
      <div className="space-y-3 text-sm">
        <div className="font-medium">{t("settingsBillingSlowTitle")}</div>
        <div className="text-neutral-600">{t("settingsBillingSlowBody")}</div>
        <button
          type="button"
          className="rounded border px-3 py-1 text-xs"
          onClick={() => window.location.reload()}
        >
          {t("settingsBillingRefresh")}
        </button>
      </div>
    );
  }

  if (confirmed) {
    return (
      <div className="space-y-2 text-sm">
        <div className="font-medium">{t("settingsBillingSavingCard")}</div>
        <div className="text-neutral-600">
          {t("settingsBillingWaitingConfirmation")}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      {}
      <AddressElement
        options={{
          mode: "billing",
          fields: { phone: "auto" },
          display: { name: "organization" },
        }}
      />
      {error && (
        <div className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}
      <button
        type="submit"
        disabled={!stripe || submitting}
        className="w-full rounded bg-neutral-900 px-3 py-2 text-sm text-white disabled:opacity-50"
      >
        {submitting ? t("settingsSaving") : t("settingsBillingSaveCard")}
      </button>
    </form>
  );
}

function AlreadyConfigured({ companyId }: { companyId: string }) {
  const api = useApiClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openPortal() {
    setLoading(true);
    setError(null);
    try {
      const r = await api.post<{ url: string }>(
        `/api/billing/tenants/${companyId}/portal-session`,
        {},
      );
      if (!r?.url) throw new Error(t("settingsBillingNoPortalUrl"));
      leaveApp(r.url);
    } catch (err) {
      setError((err as Error).message ?? t("settingsBillingPortalFailed"));
      setLoading(false);
    }
  }

  return (
    <Centered>
      <div className="space-y-3 text-sm">
        <div className="font-medium">{t("settingsBillingAllSet")}</div>
        <div className="text-neutral-600">{t("settingsBillingCardOnFile")}</div>
        <button
          type="button"
          onClick={openPortal}
          disabled={loading}
          className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs hover:bg-neutral-50 disabled:opacity-50"
        >
          {loading ? t("settingsBillingOpening") : t("settingsBillingManage")}
        </button>
        {error && (
          <div className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
        <div>
          <a href="/" className="text-blue-600 underline">
            {t("settingsBackToWorkspace")}
          </a>
        </div>
      </div>
    </Centered>
  );
}

function AdminOnly({ prepaid }: { prepaid: boolean }) {
  return (
    <Centered>
      <div className="space-y-3 text-sm" data-testid="billing-admin-only">
        <div className="font-medium">{t("settingsBillingAdminOnlyTitle")}</div>
        <div className="text-neutral-600">
          {prepaid
            ? t("settingsBillingAdminOnlyPrepaid")
            : t("settingsBillingAdminOnlyCard")}
        </div>
        <div>
          <a href="/" className="text-blue-600 underline">
            {t("settingsBackToWorkspace")}
          </a>
        </div>
      </div>
    </Centered>
  );
}

function ServicePaused({ providerAdmin }: { providerAdmin: boolean }) {
  return (
    <Centered>
      <div className="space-y-3 text-sm" data-testid="billing-service-paused">
        <div className="font-medium">{t("settingsServicePausedTitle")}</div>
        <div className="text-neutral-600">{t("settingsServicePausedBody")}</div>
        {providerAdmin && (
          <div>
            <a
              href={withBase("/settings?section=provider")}
              className="text-blue-600 underline"
              data-testid="provider-balance-link"
            >
              {t("settingsServicePausedProviderLink")}
            </a>
          </div>
        )}
        <div>
          <a href="/" className="text-blue-600 underline">
            {t("settingsBackToWorkspace")}
          </a>
        </div>
      </div>
    </Centered>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md p-8 text-sm">
      <div className="rounded border border-neutral-200 px-4 py-6">
        {children}
      </div>
    </div>
  );
}
