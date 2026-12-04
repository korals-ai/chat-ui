import type { AuthContextProps } from "react-oidc-context";

import { isTransientRenewError } from "./renewError";

type AuthSnapshot = Pick<
  AuthContextProps,
  "isLoading" | "isAuthenticated" | "user" | "error"
>;

export function isSessionRestorePending(auth: AuthSnapshot): boolean {
  return (
    auth.isLoading ||
    (!!auth.user &&
      !auth.isAuthenticated &&
      (!auth.error || isTransientRenewError(auth.error)))
  );
}
