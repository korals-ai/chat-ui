import type { ArbNode } from "./explorerTree";

interface FolderCrumb {
  path: string;
  name: string;
}

function findFolder(nodes: ArbNode[], path: string): ArbNode | null {
  for (const node of nodes) {
    if (!node.isDir) continue;
    if (node.path === path) return node;
    if (path.startsWith(node.path + "/") && node.children) {
      const found = findFolder(node.children, path);
      if (found) return found;
    }
  }
  return null;
}

// The entries shown in a folder, in the tree's order, without the tree's
// status rows; null when the folder is not in the listings shown.
export function entriesAt(nodes: ArbNode[], folder: string): ArbNode[] | null {
  const shown = folder ? (findFolder(nodes, folder)?.children ?? null) : nodes;
  return shown?.filter((n) => n.status === undefined) ?? null;
}

// The folders from the top down to `folder`, named as the tree names them.
export function folderTrail(nodes: ArbNode[], folder: string): FolderCrumb[] {
  const trail: FolderCrumb[] = [];
  let level = nodes;
  for (;;) {
    const next = level.find(
      (n) => n.isDir && (folder === n.path || folder.startsWith(n.path + "/")),
    );
    if (!next) return trail;
    trail.push({ path: next.path, name: next.name });
    if (next.path === folder || !next.children) return trail;
    level = next.children;
  }
}
