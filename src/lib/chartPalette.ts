import { cssToken } from "@/lib/cssToken";

const SERIES_SLOTS = 8;

type ReadToken = (name: string) => string;

// Series colours in fixed slot order; a ninth series and beyond share the
// muted ink ("other") instead of a hue that would collide with a slot.
export function seriesFills(
  count: number,
  read: ReadToken = cssToken,
): string[] {
  return Array.from({ length: count }, (_, i) =>
    i < SERIES_SLOTS
      ? read(`--color-chart-${i + 1}`)
      : read("--color-text-dim"),
  );
}

// One series that crosses zero wears the sign colours, bar by bar.
export function signFills(
  values: Array<number | null>,
  read: ReadToken = cssToken,
): { positive: string; negative: string } | null {
  let above = false;
  let below = false;
  for (const v of values) {
    if (typeof v !== "number") continue;
    if (v > 0) above = true;
    else if (v < 0) below = true;
  }
  if (!above || !below) return null;
  return {
    positive: read("--color-positive"),
    negative: read("--color-negative"),
  };
}
