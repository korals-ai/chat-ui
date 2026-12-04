import { useEffect } from "react";
import { useAuth } from "react-oidc-context";

import { freshAccessToken } from "@/auth/freshToken";
import { setApiTokenGetter } from "@/lib/api";

export function TokenBridge() {
  const token = freshAccessToken(useAuth());
  useEffect(() => {
    setApiTokenGetter(() => token);
  }, [token]);
  return null;
}
