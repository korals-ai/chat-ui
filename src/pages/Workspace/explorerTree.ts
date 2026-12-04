import type React from "react";

import { isTeamRoot, skillsDisplayName } from "@/lib/skills";
import type { FileNode, FolderListing } from "@/types";

/** What a status row says: its folder is loading, or holds `count` more
 * entries than the listing shows. */
export type StatusRow = { kind: "loading" } | { kind: "more"; count: number };

export interface ArbNode {
  id: string;
  name: string;
  path: string;
  isDir: boolean;
  file?: FileNode;
  children?: ArbNode[];
  status?: StatusRow;
}

export interface Pending {
  id: string;
  parentPath: string;
  type: "internal" | "leaf";
}

export const PENDING_PREFIX = "__pending::";
const STATUS_PREFIX = "__status::";
// Two lines for a file: name, then size · date.
export const ROW_HEIGHT = 40;
export const INDENT = 14;

export function joinPath(base: string, name: string): string {
  if (!base) return name;
  return `${base}/${name}`;
}

export function parentOf(path: string): string {
  const i = path.lastIndexOf("/");
  return i < 0 ? "" : path.slice(0, i);
}

/** A folder's listing as fetched, by folder path ("" is the files root). */
export type FolderListings = ReadonlyMap<string, FolderListing>;

function loadingRow(path: string): ArbNode {
  return {
    id: `${STATUS_PREFIX}${path}`,
    name: "",
    path: joinPath(path, "__status__"),
    isDir: false,
    status: { kind: "loading" },
  };
}

function moreRow(path: string, listing: FolderListing): ArbNode {
  return {
    id: `${STATUS_PREFIX}${path}`,
    name: "",
    path: joinPath(path, "__status__"),
    isDir: false,
    status: { kind: "more", count: listing.total - listing.entries.length },
  };
}

/** The tree under `folder` from the folders listed so far. A folder not
 * listed yet has no children (it still shows as a folder); an open one
 * waiting for its listing shows a loading row, and a truncated one a row
 * counting the entries left out. Folders first, then by shown name. */
export function buildArbTree(
  listings: FolderListings,
  openFolders: ReadonlySet<string>,
  folder = "",
): ArbNode[] {
  const listing = listings.get(folder);
  if (!listing) return openFolders.has(folder) ? [loadingRow(folder)] : [];
  const nodes: ArbNode[] = listing.entries.map((entry) => ({
    id: entry.is_dir ? `dir:${entry.path}` : `file:${entry.path}`,
    name: entry.is_dir ? skillsDisplayName(entry.path, entry.name) : entry.name,
    path: entry.path,
    isDir: entry.is_dir,
    file: entry,
    children: entry.is_dir
      ? buildArbTree(listings, openFolders, entry.path)
      : undefined,
  }));
  nodes.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  if (listing.truncated && listing.total > listing.entries.length)
    nodes.push(moreRow(folder, listing));
  return nodes;
}

export function injectPending(nodes: ArbNode[], pending: Pending): boolean {
  const placeholder: ArbNode = {
    id: pending.id,
    name: "",
    path: joinPath(pending.parentPath, "__new__"),
    isDir: pending.type === "internal",
    children: pending.type === "internal" ? [] : undefined,
  };
  if (!pending.parentPath) {
    nodes.unshift(placeholder);
    return true;
  }
  const walk = (list: ArbNode[]): boolean => {
    for (const n of list) {
      if (n.path === pending.parentPath && n.isDir) {
        n.children = [placeholder, ...(n.children ?? [])];
        return true;
      }
      if (n.children && walk(n.children)) return true;
    }
    return false;
  };
  return walk(nodes);
}

export const folderColorPresets = [
  {
    name: "gray",
    bg: "bg-[var(--color-surface-2)]",
    icon: "text-[var(--color-text-dim)]",
  },
  { name: "blue", bg: "bg-blue-500/20", icon: "text-blue-400" },
  { name: "purple", bg: "bg-purple-500/20", icon: "text-purple-400" },
  { name: "pink", bg: "bg-pink-500/20", icon: "text-pink-400" },
  { name: "red", bg: "bg-red-500/20", icon: "text-red-400" },
  { name: "orange", bg: "bg-orange-500/20", icon: "text-orange-400" },
  { name: "green", bg: "bg-green-500/20", icon: "text-green-400" },
  { name: "cyan", bg: "bg-cyan-500/20", icon: "text-cyan-400" },
];

export function getFolderColorStyles(colorName: string) {
  const preset = folderColorPresets.find((p) => p.name === colorName);
  return preset || folderColorPresets[0];
}

export function sortPinnedFirst(
  nodes: ArbNode[],
  pinned: ReadonlySet<string>,
): ArbNode[] {
  const rank = (node: ArbNode) =>
    isTeamRoot(node.path) ? 0 : pinned.has(node.path) ? 1 : 2;
  const sorted = [...nodes].sort((a, b) => rank(a) - rank(b));
  return sorted.map((n) =>
    n.children ? { ...n, children: sortPinnedFirst(n.children, pinned) } : n,
  );
}

export function extractFolders(files: FileNode[]): string[] {
  const folders = new Set(files.filter((f) => f.is_dir).map((f) => f.path));
  return [...folders].sort();
}

export function getAvailableFolders(
  allFolders: string[],
  currentPath: string,
  isDir: boolean,
): string[] {
  const excludePath = isDir
    ? currentPath
    : currentPath.substring(0, currentPath.lastIndexOf("/"));
  const available = allFolders.filter(
    (folder) => folder !== excludePath && !folder.startsWith(excludePath + "/"),
  );
  if (excludePath !== "") {
    available.unshift("");
  }
  return available;
}

export function hasNativeFiles(e: React.DragEvent): boolean {
  return Array.from(e.dataTransfer.types).includes("Files");
}
