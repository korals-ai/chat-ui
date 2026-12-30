import { useEffect, useRef } from "react";
import { useAuth } from "react-oidc-context";

import { SIGNED_OUT, forgetAccounts } from "@/auth/accountScope";
import { framedByAnotherSite } from "@/auth/signInTab";
import { silentSession, storedSessionEnded } from "@/auth/silentSession";
import { reloadPage } from "@/lib/appUpdate";
import { keepLandingDraft } from "@/lib/keptLandingDraft";

import { isRenewError } from "./renewError";

// Inside another site's frame the session comes from outside the page, in one
// of two ways. The person may be signed in at the sign-in host already, from
// that site: the page asks once, unseen (silentSession.ts). Or they sign in in
// a tab (signInTab.ts), which stores the session in this origin's localStorage
// and so fires a storage event here. Either way a signed-out page reloads into
// it with its unsent text, and a page whose session ran out renews from it in
// place. A signed-in page listens for nothing.
//
// The other site's sign-out cannot reach the session stored here, so a page
// that opens with one asks once whether it still lives. If not, the page drops
// it and loads again as a page without a session.
export function FramedSession() {
  const {
    isLoading,
    isAuthenticated,
    user,
    error,
    settings,
    signinSilent,
    removeUser,
  } = useAuth();
  const signedOut = !user;
  const signedIn = !isLoading && isAuthenticated && !error;
  const waiting =
    framedByAnotherSite() &&
    !isLoading &&
    (!isAuthenticated || isRenewError(error));

  const opened = useRef(false);
  useEffect(() => {
    if (isLoading || opened.current || !framedByAnotherSite()) return;
    opened.current = true;
    if (!user) return;
    void storedSessionEnded(settings).then(async (ended) => {
      if (!ended) return;
      forgetAccounts();
      keepLandingDraft(SIGNED_OUT);
      await removeUser();
      reloadPage();
    });
  }, [isLoading, user, settings, removeUser]);

  // One question for each time the page is without a session, so an answer the
  // page cannot use is not asked for again and again. A page that had a user
  // and now has none was signed out by the person: it asks nothing, or it
  // could sign them in again before the sign-in host has ended the session.
  const asked = useRef(false);
  const hadUser = useRef(false);
  useEffect(() => {
    if (user) hadUser.current = true;
    if (signedIn) asked.current = false;
  }, [user, signedIn]);

  useEffect(() => {
    if (!waiting) return;
    let left = false;
    const takeSession = () => {
      if (signedOut) {
        keepLandingDraft();
        reloadPage();
      } else {
        void signinSilent();
      }
    };
    // WebStorageStateStore's prefix and UserManager's key.
    const key = `oidc.user:${settings.authority}:${settings.client_id}`;
    const onStorage = (e: StorageEvent) => {
      if (e.key === key && e.newValue) takeSession();
    };
    window.addEventListener("storage", onStorage);
    if (!asked.current && !(signedOut && hadUser.current)) {
      asked.current = true;
      void silentSession(settings).then((found) => {
        if (found && !left) takeSession();
      });
    }
    return () => {
      left = true;
      window.removeEventListener("storage", onStorage);
    };
  }, [waiting, signedOut, settings, signinSilent]);

  return null;
}
