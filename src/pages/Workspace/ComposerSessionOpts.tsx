import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { api, ChatWriteRefusedError } from "@/lib/api";
import { chatQuery } from "@/lib/chatAccess";
import type { UseAgentSession } from "@/hooks/useAgentSession";
import { useCurrentChatActor } from "@/hooks/useChatActor";
import type { Chat } from "@/types";

import { IntelligenceMenu, type Intelligence } from "./IntelligenceMenu";

interface SessionOptsContextValue {
  intelligence: Intelligence;
  model: string;
  memoryEnabled: boolean;
  switching: boolean;
  disabled: boolean;
  onIntelligenceChange: (next: Intelligence) => void;
  onModelChange: (next: string) => void;
  onMemoryChange: (next: boolean) => void;
}

const SessionOptsContext = createContext<SessionOptsContextValue | null>(null);

export function SessionOptsProvider({
  chatId,
  session,
  children,
}: {
  chatId: string;
  session: UseAgentSession;
  children: React.ReactNode;
}) {
  const queryClient = useQueryClient();
  const { canAct } = useCurrentChatActor();
  const { data: chat } = useQuery(chatQuery(chatId));
  const { data: models = [] } = useQuery({
    queryKey: ["chat-models"],
    queryFn: api.listModels,
    staleTime: 5 * 60 * 1000,
  });

  const [model, setModel] = useState("");
  const [intelligence, setIntelligence] = useState<Intelligence>("standard");
  const [memoryEnabled, setMemoryEnabled] = useState(true);

  const lastSessionModelRef = useRef<string | null>(null);
  const selfSwapRef = useRef(false);
  const fallbackSeededRef = useRef(false);

  useEffect(() => {
    lastSessionModelRef.current = null;
    selfSwapRef.current = false;
    fallbackSeededRef.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setModel("");
    setIntelligence("standard");
    setMemoryEnabled(true);
  }, [chatId]);

  useEffect(() => {
    if (!chat || chat.id !== chatId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIntelligence((prev) =>
      prev === "standard" && chat.extended_thinking ? "extended" : prev,
    );
    setMemoryEnabled(chat.memory_enabled ?? true);
  }, [chat, chatId]);

  useEffect(() => {
    if (!chat || chat.id !== chatId || models.length === 0) return;
    setModel((prev) => {
      const stored =
        chat.model && models.some((m) => m.id === chat.model) ? chat.model : "";
      if (!prev) {
        fallbackSeededRef.current = !stored;
        return stored || (models[0]?.id ?? chat.model);
      }
      if (fallbackSeededRef.current && stored && stored !== prev) {
        fallbackSeededRef.current = false;
        return stored;
      }
      return prev;
    });
  }, [chat, chatId, models]);

  const sessionModel = session.session?.model;
  useEffect(() => {
    if (!sessionModel) return;
    const prevSeen = lastSessionModelRef.current;
    lastSessionModelRef.current = sessionModel;
    if (models.length === 0) return;
    if (models.some((m) => m.id === sessionModel)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setModel(sessionModel);
      return;
    }
    if (prevSeen && prevSeen !== sessionModel) {
      if (selfSwapRef.current) {
        selfSwapRef.current = false;
        return;
      }
      setModel("");
      void queryClient.invalidateQueries({ queryKey: ["chat", chatId] });
    }
  }, [sessionModel, models, chatId, queryClient]);

  const patchChatCache = (patch: Partial<Chat>) => {
    queryClient.setQueryData<Chat | undefined>(["chat", chatId], (prev) =>
      prev ? { ...prev, ...patch } : prev,
    );
  };

  const saveChatOpts = (patch: Parameters<typeof api.updateChat>[1]) => {
    void api.updateChat(chatId, patch).catch((error: unknown) => {
      if (!(error instanceof ChatWriteRefusedError)) throw error;
      void queryClient.invalidateQueries({ queryKey: ["chat", chatId] });
      void queryClient.invalidateQueries({ queryKey: ["chats"] });
    });
  };

  const onModelChange = (next: string) => {
    if (!canAct || next === model) return;
    fallbackSeededRef.current = false;
    selfSwapRef.current = true;
    setModel(next);
    patchChatCache({ model: next });
    session.setSessionOpts({ model: next });
    saveChatOpts({ model: next });
  };

  const onIntelligenceChange = (next: Intelligence) => {
    if (!canAct || next === intelligence) return;
    setIntelligence(next);
    const extended = next === "extended";
    patchChatCache({ extended_thinking: extended });
    session.setSessionOpts({ extended_thinking: extended });
    saveChatOpts({ extended_thinking: extended });
  };

  const onMemoryChange = (next: boolean) => {
    if (!canAct || next === memoryEnabled) return;
    setMemoryEnabled(next);
    patchChatCache({ memory_enabled: next });
    saveChatOpts({ memory_enabled: next });
  };

  return (
    <SessionOptsContext.Provider
      value={{
        intelligence,
        model,
        memoryEnabled,
        switching: session.switchingOpts,
        disabled: session.switchingOpts || !canAct,
        onIntelligenceChange,
        onModelChange,
        onMemoryChange,
      }}
    >
      {children}
    </SessionOptsContext.Provider>
  );
}

export function ComposerSessionOptsButton() {
  const ctx = useContext(SessionOptsContext);
  if (!ctx) return null;
  return (
    <div
      aria-busy={ctx.switching}
      className={ctx.disabled ? "pointer-events-none opacity-50" : undefined}
    >
      <IntelligenceMenu
        disabled={ctx.disabled}
        intelligence={ctx.intelligence}
        onIntelligenceChange={ctx.onIntelligenceChange}
        model={ctx.model}
        onModelChange={ctx.onModelChange}
        memoryEnabled={ctx.memoryEnabled}
        onMemoryChange={ctx.onMemoryChange}
      />
    </div>
  );
}
