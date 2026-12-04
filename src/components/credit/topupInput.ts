// The custom field takes whole/decimal major units; the API takes cents.
export function customAmountCents(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  return Math.round(Number(trimmed) * 100);
}

// A provider that sells credit on its own page gets the team it is crediting
// and where to send the buyer back; the page may already carry a query.
export function providerTopupUrl(
  topupUrl: string,
  tenantId: string,
  returnTo: string,
): string {
  const url = new URL(topupUrl);
  url.searchParams.set("tenant", tenantId);
  url.searchParams.set("return", returnTo);
  return url.toString();
}

export type TopupReturn = "success" | "cancelled" | null;

// Where the payment page sent the buyer back: `/billing?topup=…`.
export function topupReturnFrom(search: string): TopupReturn {
  const v = new URLSearchParams(search).get("topup");
  return v === "success" || v === "cancelled" ? v : null;
}

const ORDER_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A payment-rail top-up sends the buyer back to `/billing?topup=<order id>`:
// the order's state is read from the server, never from the return.
export function topupOrderFrom(search: string): string | null {
  const v = new URLSearchParams(search).get("topup");
  return v && ORDER_ID.test(v) ? v.toLowerCase() : null;
}

const PRESET_CENTS = [2_000, 5_000, 10_000];

// The amount buttons: the usual presets inside the team's bounds; when none
// fits (a currency whose smallest top-up is far larger), the
// minimum and two multiples of it.
export function topupPresets(min: number, max: number): number[] {
  const fixed = PRESET_CENTS.filter((c) => c >= min && c <= max);
  if (fixed.length > 0) return fixed;
  return [min, min * 2, min * 5].filter((c) => c <= max);
}
