import { createContext } from "react";

import type { ContextStatus } from "@/lib/chatSessionPool";

// The chat's length reaches the composer's Note key points button (it pulses
// once the chat is getting long) without threading it through the thread.
export const ContextStatusContext = createContext<ContextStatus | null>(null);
