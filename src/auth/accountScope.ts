// The account a page acts for: the signed-in user (the OIDC `sub`) and the
// tenant selected for them. It is fixed once per page, when the page's auth
// has loaded, and never changes after: a workspace switch or another sign-in
// is a new page. Browser state that belongs to an account is stored under
// the keys below, so a value written under one account is never read under
// another; entering an account drops other users' state, and sign-out
// drops all of it.

const PREFIX = "korals.account:";
const ANY_TENANT = "*";
const SELECTION = "activeTenantId";

// Keys written before the account scope; deleted with
// adoptAndDropLegacyKeys once no browser holds them.
const LEGACY_SELECTION = "korals.activeTenantId";
const LEGACY_KEYS = new Set([
  LEGACY_SELECTION,
  "chatPool.connectedIds",
  "pendingFirstMessage",
  "pendingFirstOptions",
  "providerConsole.key",
]);
const LEGACY_DRAFT_PREFIX = "file-draft:";

interface Account {
  user: string | null;
  tenant: string | null;
}

export const SIGNED_OUT: Account = { user: null, tenant: null };

let page: Account | null = null;

export function pageAccount(): Account {
  if (page === null) throw new Error("page account read before it was entered");
  return page;
}

export function enterAccount(user: string | null): Account {
  adoptAndDropLegacyKeys(user);
  if (user !== null) forgetOtherUsers(user);
  page = user === null ? SIGNED_OUT : { user, tenant: storedSelection(user) };
  return page;
}

// Workspace state: one user in one tenant. A signed-out page has no tenant,
// so what it stores is handed to whoever signs in next in this tab.
export function workspaceKey(
  name: string,
  account: Account = pageAccount(),
): string {
  return keyOf(account.user, encodeURIComponent(account.tenant ?? ""), name);
}

export function selectionKey(user: string): string {
  return keyOf(user, ANY_TENANT, SELECTION);
}

function storedSelection(user: string): string | null {
  try {
    return window.localStorage.getItem(selectionKey(user));
  } catch {
    return null;
  }
}

export function storeSelection(tenant: string): void {
  const { user } = pageAccount();
  if (user === null) throw new Error("no signed-in user to select a tenant");
  try {
    window.localStorage.setItem(selectionKey(user), tenant);
  } catch {
    // Storage unavailable: the reload that follows acts for the default.
  }
}

export function selectionMovedSincePageLoad(): boolean {
  const { user, tenant } = pageAccount();
  return user !== null && storedSelection(user) !== tenant;
}

// The selection the server refused (`/api/me` 403 or 400): the user is no
// longer in that tenant. Dropping it makes the next load act for their
// default tenant.
export function forgetSelection(): void {
  const { user } = pageAccount();
  if (user === null) return;
  try {
    window.localStorage.removeItem(selectionKey(user));
  } catch {
    // Storage unavailable: nothing was stored there either.
  }
}

export function forgetAccounts(): void {
  removeKeys(() => true);
}

// A user with no selection of their own takes the one this browser held
// before the account scope, so the deploy does not move them to their
// default tenant; `/api/me` still refuses it if they are not a member. Then
// every unscoped key goes, whoever enters.
function adoptAndDropLegacyKeys(user: string | null): void {
  try {
    const legacy = window.localStorage.getItem(LEGACY_SELECTION);
    if (user !== null && legacy && storedSelection(user) === null)
      window.localStorage.setItem(selectionKey(user), legacy);
  } catch {
    // Storage unavailable: there is nothing to adopt.
  }
  for (const storage of ["localStorage", "sessionStorage"] as const) {
    try {
      const store = window[storage];
      const doomed: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i);
        if (
          key !== null &&
          (LEGACY_KEYS.has(key) || key.startsWith(LEGACY_DRAFT_PREFIX))
        )
          doomed.push(key);
      }
      for (const key of doomed) store.removeItem(key);
    } catch {
      // Storage unavailable: nothing was stored there either.
    }
  }
}

function forgetOtherUsers(user: string): void {
  const own = encodeURIComponent(user);
  removeKeys((keyUser) => keyUser !== "" && keyUser !== own);
}

function keyOf(user: string | null, tenantPart: string, name: string): string {
  return `${PREFIX}${encodeURIComponent(user ?? "")}:${tenantPart}:${name}`;
}

function removeKeys(match: (encodedUser: string) => boolean): void {
  for (const store of [window.localStorage, window.sessionStorage]) {
    try {
      const doomed: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i);
        if (key === null || !key.startsWith(PREFIX)) continue;
        const user = key.slice(PREFIX.length).split(":", 1)[0] ?? "";
        if (match(user)) doomed.push(key);
      }
      for (const key of doomed) store.removeItem(key);
    } catch {
      // Storage unavailable: nothing was stored there either.
    }
  }
}
