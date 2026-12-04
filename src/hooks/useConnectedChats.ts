import { useMemo, useSyncExternalStore } from "react";

import { getConnectedChatIds, subscribeConnected } from "@/lib/chatSessionPool";

export function useConnectedChats(): Set<string> {
  const ids = useSyncExternalStore(
    subscribeConnected,
    getConnectedChatIds,
    getConnectedChatIds,
  );
  return useMemo(() => new Set(ids), [ids]);
}
