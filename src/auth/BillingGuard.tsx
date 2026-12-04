import { useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useAuth } from "react-oidc-context";

import { getPublicConfig } from "@/auth/config";
import { useMe } from "@/auth/useMe";
import { t } from "@/i18n";

function isStripeTestMode(): boolean {
  return (
    getPublicConfig()?.stripe_publishable_key?.startsWith("pk_test_") ?? false
  );
}

export default function BillingGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = useAuth();
  const me = useMe();
  const [dismissed, setDismissed] = useState(false);

  const status = me.data?.company?.billing_status;
  const showOverlay =
    auth.isAuthenticated &&
    !me.isLoading &&
    !!me.data &&
    status === "suspended" &&
    !dismissed;

  return (
    <div className="relative h-full w-full">
      {children}
      {showOverlay && (
        <div
          className={[
            "absolute inset-0 flex items-center justify-center",
            "bg-white/60 backdrop-blur-[1px] dark:bg-neutral-900/60",
          ].join(" ")}
          role="dialog"
          aria-modal="false"
          aria-labelledby="billing-lock-title"
        >
          <BillingLockCard onDismiss={() => setDismissed(true)} />
        </div>
      )}
    </div>
  );
}

function BillingLockCard({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div
      className={[
        "relative max-w-md rounded-xl border bg-white p-6 shadow-lg",
        "dark:border-neutral-700 dark:bg-neutral-900",
      ].join(" ")}
    >
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t("accountClose")}
        className={[
          "absolute end-3 top-3 rounded p-1 text-neutral-400",
          "hover:bg-neutral-100 hover:text-neutral-600",
          "dark:hover:bg-neutral-800 dark:hover:text-neutral-300",
        ].join(" ")}
      >
        <X className="h-4 w-4" />
      </button>
      <h2
        id="billing-lock-title"
        className="pe-6 text-lg font-medium text-neutral-900 dark:text-neutral-50"
      >
        {t("accountBillingPausedTitle")}
      </h2>
      <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
        {t("accountBillingPausedBody")}
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          to="/billing"
          className={[
            "inline-flex items-center justify-center rounded-md px-4 py-2",
            "text-sm font-medium",
            "bg-neutral-900 text-white hover:bg-neutral-800",
            "dark:bg-neutral-50 dark:text-neutral-900 dark:hover:bg-neutral-200",
          ].join(" ")}
        >
          {t("accountBillingUpdatePayment")}
        </Link>
        {isStripeTestMode() && (
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {t("accountBillingTestMode")}
          </span>
        )}
      </div>
    </div>
  );
}
