import { useEffect } from "react";
import { useAuth } from "react-oidc-context";

import { framedByAnotherSite } from "@/auth/signInTab";
import { reloadPage } from "@/lib/appUpdate";
import { keepLandingDraft } from "@/lib/keptLandingDraft";

import { isRenewError } from "./renewError";

// Inside another site's frame the person signs in in a tab (signInTab.ts).
// That tab stores the session in this origin's localStorage, which fires a
// storage event here: a signed-out page reloads into it with its unsent text,
// a page whose session ran out renews from it in place. A signed-in page
// listens to nothing.
export function FramedSession() {
  const { isLoading, isAuthenticated, user, error, settings, signinSilent } =
    useAuth();
  const signedOut = !user;
  const waiting =
    framedByAnotherSite() &&
    !isLoading &&
    (!isAuthenticated || isRenewError(error));

  useEffect(() => {
    if (!waiting) return;
    // WebStorageStateStore's prefix and UserManager's key.
    const key = `oidc.user:${settings.authority}:${settings.client_id}`;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key || !e.newValue) return;
      if (signedOut) {
        keepLandingDraft();
        reloadPage();
      } else {
        void signinSilent();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [waiting, signedOut, settings, signinSilent]);

  return null;
}
