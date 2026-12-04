type OpenFileListener = (path: string) => void;

const listeners = new Set<OpenFileListener>();

export function subscribeOpenFile(fn: OpenFileListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function openFileInViewer(path: string): boolean {
  if (listeners.size === 0) return false;
  for (const fn of listeners) fn(path);
  return true;
}
