import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "react-oidc-context";

import { enterAccount } from "@/auth/accountScope";
import {
  onSelectionChangedInAnotherTab,
  reloadIfSelectionMoved,
} from "@/auth/activeTenant";
import { silentAnswerFrame } from "@/auth/signInTab";
import { routePath } from "@/lib/basePath";
import { restoreLandingDraft } from "@/lib/keptLandingDraft";

// Nothing below renders until the page has entered its account, so every
// request, socket and stored value reads the one account the page acts for.
export function AccountGate({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const user = auth.user?.profile.sub ?? null;
  const [entered, setEntered] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    if (entered || auth.isLoading) return;
    enterAccount(user);
    // The kept text is for the page, which may not have loaded again yet.
    if (!silentAnswerFrame()) restoreLandingDraft();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEntered(true);
  }, [entered, auth.isLoading, user]);

  useEffect(() => {
    if (!entered) return;
    return onSelectionChangedInAnotherTab(() =>
      reloadIfSelectionMoved(routePath(window.location.pathname)),
    );
  }, [entered]);

  useEffect(() => {
    if (entered) reloadIfSelectionMoved(pathname);
  }, [entered, pathname]);

  return entered ? children : null;
}
