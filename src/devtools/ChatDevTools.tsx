import {
  createDevToolsPlugin,
  DevToolsModal,
} from "@assistant-ui/react-devtools";
import { useEffect, useState } from "react";

import {
  poolDebugSnapshot,
  type PoolEntryDebugView,
} from "@/lib/chatSessionPool";

const POLL_MS = 500;

function SessionPoolTab() {
  const [entries, setEntries] = useState<PoolEntryDebugView[]>(() =>
    poolDebugSnapshot(),
  );
  useEffect(() => {
    const id = window.setInterval(
      () => setEntries(poolDebugSnapshot()),
      POLL_MS,
    );
    return () => window.clearInterval(id);
  }, []);
  return (
    <pre data-testid="devtools-session-pool" style={{ fontSize: 11 }}>
      {JSON.stringify(entries, null, 2)}
    </pre>
  );
}

const sessionPoolTab = createDevToolsPlugin({
  id: "session-pool",
  label: "Session pool",
  Component: SessionPoolTab,
});

const PLUGINS = [sessionPoolTab];

export default function ChatDevTools() {
  return <DevToolsModal plugins={PLUGINS} />;
}
