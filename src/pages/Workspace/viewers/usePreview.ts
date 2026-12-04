import { useEffect, useState } from "react";

import { api, type PreviewAnswer } from "@/lib/api";

/** Where a server-made preview stands for the viewer. "unavailable" means show
 * what the viewer showed before previews: an older server, a refused or failed
 * preview, or a network error all land there. */
type PreviewPhase =
  | { phase: "waiting" }
  | { phase: "ready"; answer: PreviewAnswer & { key: string; entry: string } }
  | { phase: "unavailable" };

const WAITING: PreviewPhase = { phase: "waiting" };

/** Asks the workspace for path's preview and polls while it is being made, at
 * the pace its Retry-After sets. */
export function usePreview(path: string): PreviewPhase {
  const [seen, setSeen] = useState<{ path: string; phase: PreviewPhase }>({
    path,
    phase: WAITING,
  });

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const setPhase = (phase: PreviewPhase) => setSeen({ path, phase });

    const ask = async () => {
      try {
        const { answer, retryAfterMs } = await api.previewStatus(path);
        if (cancelled) return;
        if (!answer || answer.state === "failed") {
          setPhase({ phase: "unavailable" });
          return;
        }
        if (answer.state === "ready" && answer.key && answer.entry) {
          setPhase({
            phase: "ready",
            answer: { ...answer, key: answer.key, entry: answer.entry },
          });
          return;
        }
        setPhase(WAITING);
        timer = setTimeout(() => void ask(), retryAfterMs);
      } catch {
        if (!cancelled) setPhase({ phase: "unavailable" });
      }
    };
    void ask();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [path]);

  return seen.path === path ? seen.phase : WAITING;
}
