import type { PriceExample } from "./providerApi";

// Mirrors identity's pricing: the
// same integer rounding, so the live preview never disagrees with the example
// the server returns after a save. Both prices are multiples of the same
// cost: what the customer pays (the owner's multiplier) and what the platform
// charges the owner (its wholesale markup).
const BPS = 10_000;
const EXAMPLE_COST_CENTS = 10_000;
const MAX_MULTIPLIER_BPS = 1_000_000;

export function priceExample(
  multiplierBps: number,
  markupBps: number,
): PriceExample {
  const price = Math.floor((EXAMPLE_COST_CENTS * multiplierBps) / BPS);
  const wholesale = Math.floor((EXAMPLE_COST_CENTS * markupBps) / BPS);
  return {
    cost_cents: EXAMPLE_COST_CENTS,
    customer_price_cents: price,
    wholesale_cents: wholesale,
    owner_keeps_cents: price - wholesale,
  };
}

// "1.5", "1.50", "2", "0" → basis points; up to four decimals, the precision
// the server stores. Anything else (blank, negative, "1,5", above the
// server's ceiling) is null. Zero is a price: the koral charges nothing.
export function parseMultiplier(raw: string): number | null {
  const trimmed = raw.trim();
  const m = /^(\d+)(?:\.(\d{1,4}))?$/.exec(trimmed);
  if (!m) return null;
  const whole = Number(m[1]);
  const frac = Number((m[2] ?? "").padEnd(4, "0"));
  const bps = whole * BPS + frac;
  if (bps > MAX_MULTIPLIER_BPS) return null;
  return bps;
}

export function formatMultiplier(bps: number): string {
  const value = bps / BPS;
  const digits = bps % 100 === 0 ? 2 : bps % 10 === 0 ? 3 : 4;
  return `${value.toFixed(digits)}×`;
}

export function multiplierInputValue(bps: number): string {
  return formatMultiplier(bps).slice(0, -1);
}
