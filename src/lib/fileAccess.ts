import type { FileNode } from "@/types";

export function isEditable(file: Pick<FileNode, "can_edit">): boolean {
  return file.can_edit !== false;
}
