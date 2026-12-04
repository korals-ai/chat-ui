// Warms lazy chunks while the page is idle, only on a link that can afford
// it.
// The check is quicklink's (GoogleChromeLabs/quicklink, Apache-2.0) made
// stricter: Save-Data on, a cellular (metered) link, an effective type
// below 4g, or a browser that does not say, means nothing is fetched before
// the member asks for it.

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  type?: string;
}

export function linkAllowsPrefetch(
  connection: NetworkInformationLike | undefined,
): boolean {
  if (!connection) return false;
  if (connection.saveData) return false;
  if (connection.type === "cellular") return false;
  return connection.effectiveType === "4g";
}

type IdleWindow = Pick<
  Window,
  "requestIdleCallback" | "cancelIdleCallback" | "navigator"
>;

// Runs each loader in an idle period when the link allows it, checked at
// that moment; returns the cancel.
export function prefetchOnIdle(
  loaders: ReadonlyArray<() => Promise<unknown>>,
  win: IdleWindow = window,
): () => void {
  if (typeof win.requestIdleCallback !== "function") return () => {};
  const navigatorWithConnection = win.navigator as Navigator & {
    connection?: NetworkInformationLike;
  };
  const handle = win.requestIdleCallback(() => {
    if (!linkAllowsPrefetch(navigatorWithConnection.connection)) return;
    for (const load of loaders) load().catch(() => {});
  });
  return () => win.cancelIdleCallback(handle);
}
