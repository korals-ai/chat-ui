type AttachmentListener = (item: AttachmentRef) => void;

export interface AttachmentRef {
  path: string;
  name: string;
  isDir: boolean;
}

const attachmentListeners = new Set<AttachmentListener>();

export function subscribeAttachmentInsert(fn: AttachmentListener): () => void {
  attachmentListeners.add(fn);
  return () => {
    attachmentListeners.delete(fn);
  };
}

export function insertAttachment(item: AttachmentRef): boolean {
  if (attachmentListeners.size === 0) return false;
  for (const fn of attachmentListeners) fn(item);
  return true;
}

export function basenameOf(path: string): string {
  const i = path.lastIndexOf("/");
  return i >= 0 ? path.slice(i + 1) : path;
}

export function dirnameOf(path: string): string {
  const i = path.lastIndexOf("/");
  return i >= 0 ? path.slice(0, i) : "";
}

export function atRef(path: string, isDir: boolean): string {
  const raw = isDir ? `${path}/` : path;
  const escaped = raw.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `@"${escaped}"`;
}
