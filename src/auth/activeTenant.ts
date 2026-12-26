import {
  forgetSelection,
  pageAccount,
  selectionKey,
  selectionMovedSincePageLoad,
  storeSelection,
} from "./accountScope";
import { withBase } from "@/lib/basePath";

export function getActiveTenantId(): string | null {
  return pageAccount().tenant;
}

export function switchTenant(id: string): void {
  storeSelection(id);
  window.location.replace(withBase("/"));
}

// The server refused the page's tenant: reload acting for the default one.
export function dropRefusedSelection(): void {
  forgetSelection();
  window.location.reload();
}

export function onSelectionChangedInAnotherTab(fn: () => void): () => void {
  const { user } = pageAccount();
  if (user === null) return () => {};
  const key = selectionKey(user);
  const storage = (e: StorageEvent) => {
    if (e.key === key && e.oldValue !== e.newValue) fn();
  };
  window.addEventListener("storage", storage);
  return () => window.removeEventListener("storage", storage);
}

const TENANT_SCOPED_PATHS = new Set(["/", "/billing", "/settings"]);

export function reloadTargetAfterTenantChange(
  pathname: string | null,
): string | null {
  return pathname !== null && TENANT_SCOPED_PATHS.has(pathname)
    ? pathname
    : null;
}

// A page keeps the tenant it loaded with. Another tab's switch reloads a
// tenant-scoped page at once; a page that was elsewhere then reloads when it
// enters a tenant-scoped one. pathname is a route path.
export function reloadIfSelectionMoved(pathname: string | null): void {
  if (!selectionMovedSincePageLoad()) return;
  const target = reloadTargetAfterTenantChange(pathname);
  if (target) window.location.replace(withBase(target));
}

export function tenantSubprotocols(): string[] {
  const id = getActiveTenantId();
  return id ? [`tenant.${id}`] : [];
}
