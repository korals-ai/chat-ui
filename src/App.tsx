import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import Workspace from "@/pages/Workspace";
import AcceptInvite from "@/pages/AcceptInvite";
import AppPass from "@/pages/AppPass";
import NotFound from "@/pages/NotFound";
import AuthCallback from "@/auth/AuthCallback";
import { FramedSession } from "@/auth/FramedSession";
import BillingGuard from "@/auth/BillingGuard";
import { TokenBridge } from "@/auth/tokenBridge";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { logger } from "@/lib/log";
import { AccountGate } from "@/auth/AccountGate";
import { t } from "@/i18n";

const log = logger("app");

const BillingPage = lazy(() => import("@/pages/Billing"));
const SettingsPage = lazy(() => import("@/pages/Settings"));
const About = lazy(() => import("@/pages/About"));
const TermsPage = lazy(() =>
  import("@/pages/Legal").then((m) => ({ default: m.TermsPage })),
);
const PrivacyPage = lazy(() =>
  import("@/pages/Legal").then((m) => ({ default: m.PrivacyPage })),
);

export default function App() {
  useEffect(() => {
    document.documentElement.dataset.appReady = "true";
  }, []);

  return (
    <AccountGate>
      <TokenBridge />
      <FramedSession />
      {}
      <ErrorBoundary
        onError={(error, info) =>
          log.error("route crash", error, info.componentStack)
        }
        fallback={({ error, reset }) => (
          <AppCrash error={error} reset={reset} />
        )}
      >
        <Suspense fallback={<RouteLoading />}>
          <Routes>
            {}
            <Route
              path="/"
              element={
                <BillingGuard>
                  <Workspace />
                </BillingGuard>
              }
            />
            {}
            <Route path="/billing" element={<BillingPage />} />
            {}
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/invite/:token" element={<AcceptInvite />} />
            <Route path="/app-pass" element={<AppPass />} />
            {}
            {}
            <Route path="/about" element={<About />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            {}
            <Route path="/workspace/*" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </AccountGate>
  );
}

function RouteLoading() {
  return (
    <div className="p-8 text-sm text-[var(--color-text-dim)]">
      {t("loading")}
    </div>
  );
}

function AppCrash({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md p-8 text-sm">
      <div className="font-medium">{t("accountSomethingWentWrong")}</div>
      <div className="mt-2 rounded bg-red-50 px-3 py-2 text-red-700">
        {error.message || t("accountUnknownError")}
      </div>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={reset}
          className="rounded border px-3 py-1 text-xs"
        >
          {t("accountTryAgain")}
        </button>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded bg-neutral-900 px-3 py-1 text-xs text-white"
        >
          {t("accountReloadPage")}
        </button>
      </div>
    </div>
  );
}
