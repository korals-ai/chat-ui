import { useEffect, useState } from "react";

import type { ConnectionPhase } from "@/components/assistant-ui/elements/connection-state";

export const RECONNECTED_FLASH_MS = 2_000;

interface Inputs {
  chatId: string;
  warming: boolean;
  stalled: boolean;
  open: boolean;
}

interface Memory {
  chatId: string;
  warming: boolean;
  open: boolean;
  wasWarming: boolean;
  resumed: boolean;
}

function remember(prev: Memory, { chatId, warming, open }: Inputs): Memory {
  if (prev.chatId !== chatId) {
    return { chatId, warming, open, wasWarming: warming, resumed: false };
  }
  if (prev.warming === warming && prev.open === open) return prev;
  if (warming)
    return { chatId, warming, open, wasWarming: true, resumed: false };
  if (open && prev.wasWarming) {
    return { chatId, warming, open, wasWarming: false, resumed: true };
  }
  return { ...prev, warming, open };
}

// The transcript stays where it is while the workspace restarts; this only
// decides which line the strip above it shows. "resumed" is the first open
// socket after a warming episode, for a moment, then nothing.
export function useConnectionPhase(inputs: Inputs): ConnectionPhase {
  const [memory, setMemory] = useState<Memory>(() =>
    remember(
      { ...inputs, wasWarming: false, resumed: false, chatId: "" },
      inputs,
    ),
  );
  const next = remember(memory, inputs);
  if (next !== memory) setMemory(next);

  useEffect(() => {
    if (!memory.resumed) return;
    const timer = setTimeout(
      () => setMemory((m) => (m.resumed ? { ...m, resumed: false } : m)),
      RECONNECTED_FLASH_MS,
    );
    return () => clearTimeout(timer);
  }, [memory.resumed]);

  if (inputs.warming) return inputs.stalled ? "dropped" : "reconnecting";
  return next.resumed ? "resumed" : "online";
}
