interface TabCloseResult {
  filePaths: string[];
  filePath: string | null;
}

export function closeAllTabs(): TabCloseResult {
  return { filePaths: [], filePath: null };
}

export function closeOtherTabs(
  paths: readonly string[],
  keepPath: string,
): TabCloseResult {
  if (!paths.includes(keepPath)) {
    return { filePaths: [...paths], filePath: keepPath };
  }
  return { filePaths: [keepPath], filePath: keepPath };
}

export function closeTabsToRight(
  paths: readonly string[],
  fromPath: string,
  activePath: string | null,
): TabCloseResult {
  const idx = paths.indexOf(fromPath);
  if (idx === -1) return { filePaths: [...paths], filePath: activePath };
  const filePaths = paths.slice(0, idx + 1);
  const filePath =
    activePath !== null && filePaths.includes(activePath)
      ? activePath
      : fromPath;
  return { filePaths, filePath };
}
