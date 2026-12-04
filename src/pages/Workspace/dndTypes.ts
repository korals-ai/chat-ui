export const ARBORIST_NODE_TYPE = "NODE";

export interface ArboristDragItem {
  id: string;
  dragIds: string[];
}

export function arbIdToPath(
  id: string,
): { path: string; isDir: boolean } | null {
  const colon = id.indexOf(":");
  if (colon === -1) return null;
  const kind = id.slice(0, colon);
  const path = id.slice(colon + 1);
  if (!path) return null;
  return { path, isDir: kind === "dir" };
}
