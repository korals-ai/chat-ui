interface DeleteTarget {
  path: string;
  isDir: boolean;
}

export interface DeleteEntriesDeps {
  deleteFile: (path: string) => Promise<unknown>;
  deleteFolder: (path: string) => Promise<unknown>;
  confirmFolder: (path: string) => boolean;
  onError: (message: string) => void;
  invalidate: () => void;
}

export async function deleteEntries(
  targets: readonly DeleteTarget[],
  deps: DeleteEntriesDeps,
): Promise<void> {
  try {
    for (const target of targets) {
      if (target.isDir) {
        if (!deps.confirmFolder(target.path)) continue;
        await deps.deleteFolder(target.path);
      } else {
        await deps.deleteFile(target.path);
      }
    }
  } catch (err) {
    deps.onError(err instanceof Error ? err.message : String(err));
  } finally {
    deps.invalidate();
  }
}
