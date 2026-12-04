import { APP_SLUG, IMAGE_DIGEST, type Release } from "@/lib/apps";

export const DEPLOY_APP_TOOL = "mcp__apps__deploy_app";

export function deployedAppSlug(args: unknown): string | null {
  if (typeof args !== "object" || args === null) return null;
  const app = (args as Record<string, unknown>).app;
  return typeof app === "string" && APP_SLUG.test(app) ? app : null;
}

export function deployedDigest(args: unknown): string | null {
  if (typeof args !== "object" || args === null) return null;
  const digest = (args as Record<string, unknown>).image_digest;
  return typeof digest === "string" && IMAGE_DIGEST.test(digest)
    ? digest
    : null;
}

// The release a deploy made: the newest deploy of that image. Releases come
// newest first.
export function deployedRelease(
  releases: readonly Release[],
  digest: string | null,
): Release | null {
  if (digest === null) return null;
  return (
    releases.find((r) => r.kind === "deploy" && r.image_digest === digest) ??
    null
  );
}

type LoosePart = {
  type?: unknown;
  toolName?: unknown;
  args?: unknown;
  result?: unknown;
  isError?: unknown;
};

export function isDeployAppCardPart(raw: unknown): boolean {
  if (typeof raw !== "object" || raw === null) return false;
  const part = raw as LoosePart;
  return (
    part.type === "tool-call" &&
    part.toolName === DEPLOY_APP_TOOL &&
    part.result !== undefined &&
    part.isError !== true &&
    deployedAppSlug(part.args) !== null
  );
}
