import { useCallback, useEffect, useRef, useState } from "react";

const MAX_LIFETIME_MS = 60_000;

interface RecentUploads {
  recent: ReadonlySet<string>;
  markRecent: (paths: string[]) => void;
  dismiss: (path: string) => void;
}

export function useRecentUploads(
  maxLifetimeMs: number = MAX_LIFETIME_MS,
): RecentUploads {
  const [recent, setRecent] = useState<ReadonlySet<string>>(() => new Set());
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((path: string) => {
    const existing = timers.current.get(path);
    if (existing) {
      clearTimeout(existing);
      timers.current.delete(path);
    }
    setRecent((prev) => {
      if (!prev.has(path)) return prev;
      const next = new Set(prev);
      next.delete(path);
      return next;
    });
  }, []);

  const markRecent = useCallback(
    (paths: string[]) => {
      if (paths.length === 0) return;
      setRecent((prev) => {
        const next = new Set(prev);
        for (const p of paths) next.add(p);
        return next;
      });
      for (const p of paths) {
        const existing = timers.current.get(p);
        if (existing) clearTimeout(existing);
        timers.current.set(
          p,
          setTimeout(() => dismiss(p), maxLifetimeMs),
        );
      }
    },
    [dismiss, maxLifetimeMs],
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const t of map.values()) clearTimeout(t);
      map.clear();
    };
  }, []);

  return { recent, markRecent, dismiss };
}
