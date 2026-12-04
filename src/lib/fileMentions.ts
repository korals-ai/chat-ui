import { workspaceRelativePath } from "@/lib/fileOps";
import { isCrossOriginHref } from "@/lib/isCrossOriginHref";
import type { FileSearchResult } from "@/types";

// The names a chat links, from one bounded search across the workspace.
// `complete` is false when the search stopped short: a basename found once
// may then not be the only one, so only exact paths link.
export interface FileIndex {
  byPath: ReadonlySet<string>;
  byBasename: ReadonlyMap<string, readonly string[]>;
  complete: boolean;
}

export const EMPTY_FILE_INDEX: FileIndex = {
  byPath: new Set(),
  byBasename: new Map(),
  complete: false,
};

function basename(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

export function buildFileIndex(found: FileSearchResult): FileIndex {
  const byPath = new Set<string>();
  const byBasename = new Map<string, string[]>();
  for (const f of found.entries) {
    if (f.is_dir) continue;
    byPath.add(f.path);
    const name = basename(f.path);
    const list = byBasename.get(name);
    if (list) list.push(f.path);
    else byBasename.set(name, [f.path]);
  }
  return { byPath, byBasename, complete: !found.truncated };
}

export function resolveFileMention(
  raw: string,
  index: FileIndex,
): string | null {
  const text = workspaceRelativePath(raw.trim()).replace(/\/+$/, "");
  if (!text) return null;
  if (!text.includes(".") && !text.includes("/")) return null;
  if (index.byPath.has(text)) return text;
  if (!index.complete) return null;
  const matches = index.byBasename.get(text);
  if (matches && matches.length === 1) return matches[0] ?? null;
  return null;
}

interface FileMention {
  start: number;
  end: number;
  path: string;
}

const MENTION_TOKEN = /[\p{L}\p{N}~/][\p{L}\p{M}\p{N}\u200c._/~-]*/gu;
const TRAILING_PUNCT = /[.,;:!?)\]}>'"]$/;

export function findFileMentions(
  text: string,
  index: FileIndex,
): FileMention[] {
  const out: FileMention[] = [];
  for (const m of text.matchAll(MENTION_TOKEN)) {
    const start = m.index ?? 0;
    let cand = m[0];
    let path = resolveFileMention(cand, index);
    while (!path && cand.length > 1 && TRAILING_PUNCT.test(cand)) {
      cand = cand.slice(0, -1);
      path = resolveFileMention(cand, index);
    }
    if (path) out.push({ start, end: start + cand.length, path });
  }
  return out;
}

export function linkedWorkspaceFile(
  href: string | undefined,
  index: FileIndex,
): string | null {
  if (!href || isCrossOriginHref(href) || /^[a-z][a-z0-9+.-]*:/i.test(href))
    return null;
  const path = href.split(/[?#]/)[0] ?? "";
  try {
    return resolveFileMention(decodeURIComponent(path), index);
  } catch {
    return null;
  }
}
