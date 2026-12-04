type AuthGateDecision = "proceed" | "wait" | "recover" | "authenticate";

interface AuthGateInputs {
  ready: boolean;
  authSettling: boolean;
  hasStoredUser: boolean;
}

export function decideAuthGate({
  ready,
  authSettling,
  hasStoredUser,
}: AuthGateInputs): AuthGateDecision {
  if (ready) return "proceed";
  if (authSettling) return "wait";
  if (hasStoredUser) return "recover";
  return "authenticate";
}
