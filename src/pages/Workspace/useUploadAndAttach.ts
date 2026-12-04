import { useCallback } from "react";

import type { FileNode } from "@/types";

import { useResolvableUpload } from "./useResolvableUpload";

export interface AttachedItem {
  path: string;
  name: string;
  isDir: boolean;
}

function basename(path: string): string {
  const i = path.lastIndexOf("/");
  return i >= 0 ? path.slice(i + 1) : path;
}

export function useUploadAndAttach(
  onAttach: (...items: AttachedItem[]) => void,
) {
  const handleWritten = useCallback(
    (nodes: FileNode[]) => {
      const items = nodes.map((node) => ({
        path: node.path,
        name: basename(node.path),
        isDir: node.is_dir,
      }));
      if (items.length) onAttach(...items);
    },
    [onAttach],
  );
  return useResolvableUpload(handleWritten);
}
