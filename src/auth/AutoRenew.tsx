import { useEffect } from "react";
import { useAuth } from "react-oidc-context";

import { isTransientRenewError } from "./renewError";

const RENEW_RETRY_DELAYS_MS = [2_000, 5_000, 15_000, 30_000, 60_000];

export function AutoRenew() {
  const {
    isLoading,
    activeNavigator,
    isAuthenticated,
    user,
    error,
    signinSilent,
  } = useAuth();
  const storeLoading = isLoading && !activeNavigator;
  const needsRenew =
    !storeLoading &&
    !!user &&
    (error
      ? isTransientRenewError(error)
      : !isAuthenticated || user.expired === true);

  useEffect(() => {
    if (!needsRenew) return;
    let stopped = false;
    let inFlight = false;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const scheduleRetry = () => {
      clearTimeout(timer);
      const delay =
        RENEW_RETRY_DELAYS_MS[
          Math.min(failures - 1, RENEW_RETRY_DELAYS_MS.length - 1)
        ];
      timer = setTimeout(() => void attempt(), delay);
    };

    const attempt = async () => {
      if (stopped || inFlight) return;
      if (document.visibilityState === "hidden") return;
      inFlight = true;
      const renewed = await signinSilent();
      inFlight = false;
      if (stopped || renewed) return;
      failures += 1;
      scheduleRetry();
    };

    const onWake = () => {
      if (document.visibilityState === "hidden") return;
      clearTimeout(timer);
      void attempt();
    };

    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("online", onWake);
    window.addEventListener("focus", onWake);
    void attempt();
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("online", onWake);
      window.removeEventListener("focus", onWake);
    };
  }, [needsRenew, signinSilent]);

  return null;
}
