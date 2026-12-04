type MarkdownHref =
  | { kind: "external"; url: string }
  | { kind: "anchor"; hash: string }
  | { kind: "workspace"; path: string }
  | { kind: "unsafe" };

const SAFE_SCHEMES = new Set(["http:", "https:", "mailto:", "tel:"]);
const SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;

export function normalizeWorkspacePath(path: string): string {
  const out: string[] = [];
  for (const seg of path.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") {
      out.pop();
      continue;
    }
    out.push(seg);
  }
  return out.join("/");
}

export function resolveMarkdownHref(
  href: string,
  fromPath: string,
): MarkdownHref {
  const raw = href.trim();
  if (raw === "") return { kind: "unsafe" };
  if (raw.startsWith("#")) return { kind: "anchor", hash: raw.slice(1) };
  if (raw.startsWith("//")) return { kind: "external", url: `https:${raw}` };

  const scheme = SCHEME_RE.exec(raw)?.[0];
  if (scheme) {
    return SAFE_SCHEMES.has(scheme.toLowerCase())
      ? { kind: "external", url: raw }
      : { kind: "unsafe" };
  }

  const pathPart = raw.split(/[?#]/)[0] ?? "";
  const base = raw.startsWith("/") ? "" : dirOf(fromPath);
  const joined = base ? `${base}/${pathPart}` : pathPart;
  const path = normalizeWorkspacePath(joined);
  return path === "" ? { kind: "unsafe" } : { kind: "workspace", path };
}

function dirOf(path: string): string {
  const i = path.lastIndexOf("/");
  return i >= 0 ? path.slice(0, i) : "";
}
