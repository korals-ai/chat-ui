import type { MeResponse } from "@/auth/types";
import { ui } from "@/lib/runtimeConfig";

// Identity resolves the provider's switch (and later a tenant's) into
// /api/me as `computer_panel`, the switch's wire name; a provider that hides
// tool details never shows the log, which must not show more than the chat
// does.
export function logPanelEnabled(me: MeResponse | null | undefined): boolean {
  return me?.computer_panel === true && ui().activity !== "summary";
}
