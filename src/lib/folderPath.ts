/** The wire path of a folder in GET /api/files?path=: the files root is "."
 * (the UI's ""). */
export function folderWirePath(folder: string): string {
  return folder === "" ? "." : folder;
}
