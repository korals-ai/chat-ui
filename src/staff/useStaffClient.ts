import { useMemo } from "react";
import { useAuth } from "react-oidc-context";

import { freshAccessToken } from "@/auth/freshToken";

import { makeStaffClient, type StaffClient } from "./staffApi";

export const staffMeKey = ["staff", "me"] as const;
export const providersKey = ["staff", "providers"] as const;

/** The staff door, signed with the current platform access token. */
export function useStaffClient(): StaffClient {
  const token = freshAccessToken(useAuth());
  return useMemo(() => makeStaffClient(() => token), [token]);
}
