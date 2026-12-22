import { framedByAnotherSite } from "@/auth/signInTab";

// Payment pages refuse to be framed. Inside another site's page they open in
// a tab; a browser that blocks the tab gets the whole window.
export function leaveApp(url: string): void {
  if (!framedByAnotherSite()) {
    window.location.assign(url);
    return;
  }
  const tab = window.open(url, "_blank");
  if (tab) tab.opener = null;
  else window.open(url, "_top");
}
