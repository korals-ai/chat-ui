import { useQuery } from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";

import { useApiClient, type ApiError } from "@/auth/apiClient";

// promo / goodwill: credit given by the provider; offline_payment: money the
// team paid outside the card checkout. Only set on "grant" rows.
type GrantSource = "promo" | "goodwill" | "offline_payment";

// A card payment disputed with the bank: "opened" took its credit out,
// "won" put it back. Only set on "topup" rows.
type DisputeStage = "opened" | "won";

export interface CreditEntry {
  kind: "topup" | "debit" | "grant";
  amount_cents: number;
  created_at: string;
  grant_source?: GrantSource | null;
  dispute?: DisputeStage | null;
  // What a debit drew; null on other kinds.
  usage?: "model" | "compute" | null;
}

export interface Credit {
  prepaid: boolean;
  balance_cents: number;
  currency: string;
  recent: CreditEntry[];
  topup_min_cents: number;
  topup_max_cents: number;
  // The server's own gate: new work is refused. "owner_balance" when the
  // koral's owner balance is empty, "credit" when the team's is.
  exhausted: boolean;
  reason: "owner_balance" | "credit" | "";
}

export const CREDIT_QUERY_KEY = ["credit"] as const;

// Usage is drawn down every few minutes server-side, so the balance is
// refreshed on a similar cadence rather than only on navigation.
export function useCredit() {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery<Credit, ApiError>({
    queryKey: CREDIT_QUERY_KEY,
    queryFn: () => api.get<Credit>("/api/tenants/me/credit"),
    enabled: auth.isAuthenticated,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

// The credit the shell's useCredit already fetched, read from the query
// cache without fetching (no auth needed): for panes that only word a
// refusal by the gate's reason.
export function useCachedCredit() {
  return useQuery<Credit, ApiError>({
    queryKey: CREDIT_QUERY_KEY,
    enabled: false,
  });
}

export type CreditLevel = "ok" | "low" | "empty";

// Empty = the server's gate is shut; low = some credit, but less than the
// smallest top-up a team can buy. A team at zero on a koral that charges
// nothing is neither.
export function creditLevel(credit: Credit): CreditLevel {
  if (credit.exhausted) return "empty";
  if (credit.balance_cents <= 0) return "ok";
  if (credit.balance_cents < credit.topup_min_cents) return "low";
  return "ok";
}

// The team's own balance is below zero (usage drawn past what it had). Shown
// as the signed number wherever the balance is shown, gate shut or not.
export function isCreditNegative(credit: Credit): boolean {
  return credit.balance_cents < 0;
}

// The server's own verdict, never re-derived from the balance: a koral that
// charges nothing stays open at zero, and an empty owner balance shuts a team
// that still has credit.
export function isCreditExhausted(credit: Credit | undefined): boolean {
  return !!credit?.exhausted;
}

// The koral's owner balance is empty: every member is stopped, and no top-up
// of the team's credit reopens it (only the provider can).
export function isServicePaused(credit: Credit | undefined): boolean {
  return !!credit?.exhausted && credit.reason === "owner_balance";
}
