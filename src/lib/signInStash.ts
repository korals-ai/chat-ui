import { SIGNED_OUT, pageAccount, workspaceKey } from "@/auth/accountScope";

// What this tab hands to its next page load, across a sign-in. It is read
// back only in the account it was stored under, or, stored while signed
// out, by whoever signs in next here.

export function stash(
  name: string,
  value: unknown,
  account = pageAccount(),
): void {
  const key = workspaceKey(name, account);
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable: the value is not kept across the sign-in.
  }
}

export function takeStashed<T>(
  name: string,
  parse: (value: unknown) => T | null,
): T | null {
  const keys = [workspaceKey(name)];
  if (pageAccount().user !== null) keys.push(workspaceKey(name, SIGNED_OUT));
  for (const key of keys) {
    const value = parse(take(key));
    if (value !== null) return value;
  }
  return null;
}

function take(key: string): unknown {
  try {
    const raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
