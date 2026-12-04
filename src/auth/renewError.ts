import type { useAuth } from "react-oidc-context";

type AuthError = ReturnType<typeof useAuth>["error"];

function isRenewFailure(error: AuthError): boolean {
  if (!error) return false;
  const source = (error as { source?: string }).source;
  return source === "renewSilent" || source === "signinSilent";
}

// fetch rejects with a TypeError when the device is offline or the network is
// still waking up; oidc-client-ts raises ErrorTimeout past
// silentRequestTimeoutInSeconds. Neither says anything about the session.
// Note: a TypeError from a code bug is retried too; narrow by message if one shows up.
const TRANSIENT_ERROR_NAMES = new Set(["TypeError", "ErrorTimeout"]);

export function isTransientRenewError(error: AuthError): boolean {
  return isRenewFailure(error) && TRANSIENT_ERROR_NAMES.has(error!.name);
}

export function isRenewError(error: AuthError): boolean {
  return isRenewFailure(error) && !isTransientRenewError(error);
}
