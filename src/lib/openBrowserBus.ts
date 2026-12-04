type OpenBrowserListener = () => void;

const listeners = new Set<OpenBrowserListener>();

export function subscribeOpenBrowser(fn: OpenBrowserListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function openBrowserViewer(): void {
  for (const fn of listeners) fn();
}
