import { readFileSync } from "node:fs";
import { join } from "node:path";

export const DEV_CONFIG_PATH = "/config.json";

// The dev server's upload cap; an install sets its own in CONFIG_JSON.
export const DEV_MAX_UPLOAD_SIZE_MB = 200;

interface DevRequest {
  url?: string | undefined;
}

interface DevResponse {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
}

// The dev server's /config.json names no API and no provider: vite proxies
// /api and /transcribe from the page's own origin to VITE_API_URL, a
// provider address, whose public-config names the provider (vite.config.ts).
export function devConfigBody(theme?: unknown): string {
  const body: Record<string, unknown> = {
    maxUploadSizeMb: DEV_MAX_UPLOAD_SIZE_MB,
  };
  if (theme !== undefined) body.theme = theme;
  return JSON.stringify(body, null, 2) + "\n";
}

// THEME_JSON is re-read per request so a theme file can be tuned live.
function readTheme(themePath: string | undefined): unknown {
  if (!themePath) return undefined;
  return JSON.parse(readFileSync(themePath, "utf8")) as unknown;
}

const PROFILE_NAME = /^[a-z0-9][a-z0-9-]{0,40}$/;

// PROFILES_DIR/<name>.json is an install look to preview (`theme` and the
// landing `content`), picked per request with /config.json?profile=<name>,
// so two browser tabs can preview two looks against one dev server.
export function profileBody(profilesDir: string, name: string): string | null {
  if (!PROFILE_NAME.test(name)) return null;
  try {
    const profile = JSON.parse(
      readFileSync(join(profilesDir, `${name}.json`), "utf8"),
    ) as { theme?: unknown; content?: unknown };
    const body = JSON.parse(devConfigBody(profile.theme)) as Record<
      string,
      unknown
    >;
    if (profile.content !== undefined) body.content = profile.content;
    return JSON.stringify(body, null, 2) + "\n";
  } catch {
    return null;
  }
}

export function devConfigMiddleware(
  themePath?: string,
  profilesDir?: string,
): (req: DevRequest, res: DevResponse, next: () => void) => void {
  return (req, res, next) => {
    const [path, query = ""] = (req.url ?? "").split("?");
    if (path !== DEV_CONFIG_PATH) {
      next();
      return;
    }
    const profile = new URLSearchParams(query).get("profile");
    const body =
      (profile && profilesDir ? profileBody(profilesDir, profile) : null) ??
      devConfigBody(readTheme(themePath));
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    res.end(body);
  };
}

interface DevConfigPlugin {
  name: string;
  apply: "serve";
  configureServer(server: {
    middlewares: { use(fn: ReturnType<typeof devConfigMiddleware>): void };
  }): void;
}

// Always installed on the dev server: the SPA refuses to start without a
// /config.json. A build never reads it.
export function devConfigJson(
  env: Record<string, string | undefined>,
): DevConfigPlugin {
  const themePath = (env.THEME_JSON ?? "").trim() || undefined;
  const profilesDir = (env.PROFILES_DIR ?? "").trim() || undefined;
  return {
    name: "korals-dev-config-json",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(devConfigMiddleware(themePath, profilesDir));
    },
  };
}
