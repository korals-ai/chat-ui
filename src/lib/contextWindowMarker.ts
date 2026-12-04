export const LARGE_CONTEXT_MIN_TOKENS = 900_000;

export const LARGE_CONTEXT_LABEL = "1M";

export function hasLargeContext(maxContextTokens?: number): boolean {
  return (maxContextTokens ?? 0) >= LARGE_CONTEXT_MIN_TOKENS;
}
