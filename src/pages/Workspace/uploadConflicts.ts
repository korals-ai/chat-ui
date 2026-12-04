import type { FileNode } from "@/types";

import {
  extractFolders,
  getAvailableFolders,
  joinPath,
  parentOf,
} from "./explorerTree";

interface PendingUpload {
  file: File;
  path: string;
}

export interface UploadConflict {
  file: File;
  path: string;
  existing: FileNode;
}

export interface DuplicateUpload {
  written: FileNode;
  existingPaths: [string, ...string[]];
}

export function splitDuplicates(
  written: FileNode[],
  duplicates: Record<string, string[]>,
  visible: FileNode[],
): { duplicates: DuplicateUpload[]; clean: FileNode[] } {
  const usable = new Set(visible.filter((n) => !n.is_dir).map((n) => n.path));
  const found: DuplicateUpload[] = [];
  const clean: FileNode[] = [];
  for (const node of written) {
    const [first, ...rest] = (duplicates[node.path] ?? []).filter(
      (p) => p !== node.path && usable.has(p),
    );
    if (first === undefined) clean.push(node);
    else found.push({ written: node, existingPaths: [first, ...rest] });
  }
  return { duplicates: found, clean };
}

export function splitConflicts(
  uploads: PendingUpload[],
  tree: FileNode[],
): { conflicts: UploadConflict[]; clear: PendingUpload[] } {
  const byPath = new Map(tree.filter((n) => !n.is_dir).map((n) => [n.path, n]));
  const conflicts: UploadConflict[] = [];
  const clear: PendingUpload[] = [];
  for (const u of uploads) {
    const existing = byPath.get(u.path);
    if (existing) conflicts.push({ file: u.file, path: u.path, existing });
    else clear.push(u);
  }
  return { conflicts, clear };
}

export function suggestRenamedPath(path: string, tree: FileNode[]): string {
  const dir = parentOf(path);
  const base = path.slice(dir ? dir.length + 1 : 0);
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot) : "";
  const taken = new Set(tree.filter((n) => !n.is_dir).map((n) => n.path));
  for (let i = 2; i < 1000; i++) {
    const candidate = joinPath(dir, `${stem} (${i})${ext}`);
    if (!taken.has(candidate)) return candidate;
  }
  return joinPath(dir, `${stem} (${Date.now()})${ext}`);
}

export function foldersFor(tree: FileNode[], uploadPath: string): string[] {
  return getAvailableFolders(extractFolders(tree), uploadPath, false);
}

export function moveToFolder(path: string, folder: string): string {
  return joinPath(folder, path.slice(path.lastIndexOf("/") + 1));
}
