import { useCallback } from "react";
import type { AuthContextProps } from "react-oidc-context";
import { useQueryClient } from "@tanstack/react-query";

import { decideAuthGate } from "@/auth/authGateDecision";

// The gate in front of every action that needs a signed-in member with a
// workspace: requireAuth() answers true to go ahead; otherwise it waits out
// a restore in progress, recovers a stored session, or starts the sign-in,
// and answers false.
export function useAuthGate({
  auth,
  ready,
  authSettling,
  signIn,
}: {
  auth: AuthContextProps;
  ready: boolean;
  authSettling: boolean;
  signIn: () => void;
}): { recoverSession: () => Promise<void>; requireAuth: () => boolean } {
  const queryClient = useQueryClient();

  const recoverSession = useCallback(async () => {
    try {
      if (!auth.isAuthenticated && auth.user) {
        await auth.signinSilent();
      }
    } catch {
      // signinSilent failed → auth.error is set → SessionExpiredBanner.
    }
    await queryClient.invalidateQueries({ queryKey: ["me"] });
  }, [auth, queryClient]);

  const requireAuth = useCallback(() => {
    const decision = decideAuthGate({
      ready,
      authSettling,
      hasStoredUser: !!auth.user,
    });
    switch (decision) {
      case "proceed":
        return true;
      case "wait":
        return false;
      case "recover":
        void recoverSession();
        return false;
      case "authenticate":
        signIn();
        return false;
    }
  }, [ready, authSettling, auth.user, recoverSession, signIn]);

  return { recoverSession, requireAuth };
}
