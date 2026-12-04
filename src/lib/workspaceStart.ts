import { useEffect, useState } from "react";

import { PlatformUnavailableError } from "@/lib/api";

export const WORKSPACE_START_TIMEOUT_MS = 120_000;

export type WarmingCause = "workspace" | "platform";

export function warmingCause(error: unknown): WarmingCause {
  return error instanceof PlatformUnavailableError ? "platform" : "workspace";
}

export function useWarmingStalled(warming: boolean): boolean {
  const [stalled, setStalled] = useState(false);
  useEffect(() => {
    if (!warming) return;
    const timer = setTimeout(
      () => setStalled(true),
      WORKSPACE_START_TIMEOUT_MS,
    );
    return () => {
      clearTimeout(timer);
      setStalled(false);
    };
  }, [warming]);
  return stalled;
}
