import { withBase } from "@/lib/basePath";

// A release replaces the build a tab runs. The tab learns of it from the
// served /version and offers a reload; it reloads by itself only when
// nobody would lose anything.

const BUILD_VERSION_URL = "/version";
export const UPDATE_CHECK_INTERVAL_MS = 5 * 60_000;

export function runningBuildVersion(doc: Document): string | null {
  return (
    doc
      .querySelector<HTMLMetaElement>('meta[name="build-version"]')
      ?.getAttribute("content") || null
  );
}

export async function servedBuildVersion(
  fetchImpl: typeof fetch,
): Promise<string | null> {
  try {
    const res = await fetchImpl(withBase(BUILD_VERSION_URL), {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { version?: unknown };
    return typeof body.version === "string" && body.version
      ? body.version
      : null;
  } catch {
    return null;
  }
}

export function isOtherBuild(
  running: string | null,
  served: string | null,
): boolean {
  return running !== null && served !== null && served !== running;
}

interface ReloadMoment {
  hidden: boolean;
  turnActive: boolean;
  unsentText: boolean;
}

export function isSafeToReload(moment: ReloadMoment): boolean {
  return moment.hidden && !moment.turnActive && !moment.unsentText;
}

export function reloadPage(): void {
  window.location.reload();
}

// The chat socket's verdict on this build (the build handshake): "required" once any socket
// closed 4426 for a build below the install's minimum. It never goes back
// to "ok" until the page reloads.
type ServerUpdateVerdict = "ok" | "required";

let serverVerdict: ServerUpdateVerdict = "ok";
const verdictListeners = new Set<() => void>();

export function serverUpdateVerdict(): ServerUpdateVerdict {
  return serverVerdict;
}

export function reportUpdateRequired(): void {
  if (serverVerdict === "required") return;
  serverVerdict = "required";
  for (const fn of verdictListeners) fn();
}

export function subscribeServerUpdate(fn: () => void): () => void {
  verdictListeners.add(fn);
  return () => verdictListeners.delete(fn);
}

export function __resetServerUpdateForTests(): void {
  serverVerdict = "ok";
}
