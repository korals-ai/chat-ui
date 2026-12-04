import { basenameOf } from "@/lib/chatInsert";
import { isCrossOriginHref } from "@/lib/isCrossOriginHref";

export interface FileOp {
  path: string;
  name: string;
}

const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i;

export function isImagePath(pathOrName: string): boolean {
  return IMAGE_EXT_RE.test(pathOrName);
}

const FILE_TOOL_PATH_FIELD: Record<string, string> = {
  Write: "file_path",
  Edit: "file_path",
  MultiEdit: "file_path",
  NotebookEdit: "notebook_path",
};

// The shared files root, then the one-uid layout's: a chat from before the
// three-folder migration names its files under /home/agent ("agent" is a
// reserved login, so it is never a member's home).
const WORKSPACE_ROOTS = ["/workspace", "/home/agent"];

export function workspaceRelativePath(raw: string): string {
  let p = raw;
  for (const root of WORKSPACE_ROOTS) {
    if (p === root) return "";
    if (p.startsWith(root + "/")) {
      p = p.slice(root.length + 1);
      break;
    }
  }
  if (p.startsWith("./")) p = p.slice(2);
  return p;
}

function isHiddenPath(path: string): boolean {
  return path.split("/").some((seg) => seg.startsWith("."));
}

// The workspace file a Write/Edit-style call names, or null for any other
// call, an absolute path outside the workspace, or a hidden file.
export function writtenFilePath(
  toolName: string,
  args: unknown,
): string | null {
  const field = FILE_TOOL_PATH_FIELD[toolName];
  if (!field || typeof args !== "object" || args === null) return null;
  const rawPath = (args as Record<string, unknown>)[field];
  if (typeof rawPath !== "string" || rawPath.length === 0) return null;
  const path = workspaceRelativePath(rawPath);
  if (path.length === 0 || path.startsWith("/") || isHiddenPath(path))
    return null;
  return path;
}

// A delegated role's writes count too: they sit in its call's nested
// messages (ToolCallMessagePart.messages).
function withNestedParts(parts: readonly unknown[]): unknown[] {
  return parts.flatMap((raw) => {
    const nested = (raw as { messages?: unknown } | null)?.messages;
    if (!Array.isArray(nested)) return [raw];
    const inner = nested.flatMap((message) => {
      const content = (message as { content?: unknown } | null)?.content;
      return Array.isArray(content) ? content : [];
    });
    return [raw, ...withNestedParts(inner)];
  });
}

export function fileOpsFromParts(parts: readonly unknown[]): FileOp[] {
  const byPath = new Map<string, FileOp>();

  for (const raw of withNestedParts(parts)) {
    if (typeof raw !== "object" || raw === null) continue;
    const part = raw as {
      type?: unknown;
      toolName?: unknown;
      args?: unknown;
      result?: unknown;
      isError?: unknown;
    };

    if (part.type !== "tool-call" || typeof part.toolName !== "string") {
      continue;
    }
    if (part.result === undefined || part.isError === true) continue;
    const path = writtenFilePath(part.toolName, part.args);
    if (!path) continue;

    byPath.set(path, { path, name: basenameOf(path) });
  }

  return [...byPath.values()];
}

// The workspace image an answer embeds ("![](charts/q1.png)"), or null for a
// remote, absolute, hidden or non-image reference: those never load.
export function workspaceImagePath(href: string | undefined): string | null {
  if (
    !href ||
    isCrossOriginHref(href) ||
    /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(href)
  )
    return null;
  let path: string;
  try {
    path = decodeURIComponent(href.split(/[?#]/)[0] ?? "").trim();
  } catch {
    return null;
  }
  path = workspaceRelativePath(path);
  if (
    path.length === 0 ||
    path.startsWith("/") ||
    path.split("/").includes("..") ||
    isHiddenPath(path) ||
    !isImagePath(path)
  )
    return null;
  return path;
}

// The files a reply's Write/Edit-style calls created or changed, for its file
// cards: every one but the images, which the reply's gallery shows.
export function replyFileCards(parts: readonly unknown[]): FileOp[] {
  return fileOpsFromParts(parts).filter((op) => !isImagePath(op.name));
}
