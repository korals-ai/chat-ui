import { UserManager, type UserManagerSettings } from "oidc-client-ts";

import { logger } from "@/lib/log";

const log = logger("auth");

// The hidden frame loads this whole app once more to hand the answer back, and
// nothing on the page waits for it.
const TIMEOUT_S = 30;

/**
 * Asks the sign-in host, in a hidden frame and with no page of its own, for a
 * session of the person it already knows. True once that session is stored.
 *
 * A manager of its own, not the page's: "nobody is signed in" is the usual
 * answer for a visitor, and in the page's own state it would read as a session
 * that ran out.
 */
export async function silentSession(
  settings: UserManagerSettings,
): Promise<boolean> {
  const manager = new UserManager({ ...settings, automaticSilentRenew: false });
  try {
    // The frame, not a stored refresh token: that one may belong to a session
    // that has ended while a newer one is live.
    const user = await manager.signinSilent({
      forceIframeAuth: true,
      silentRequestTimeoutInSeconds: TIMEOUT_S,
    });
    return user !== null;
  } catch (e) {
    log.info("no session to pick up in this frame:", e);
    return false;
  }
}
