import { useRef, useState } from "react";

// Owns the open terminal tabs: the list, the active one, and their numbers
// (a closed terminal's number is not reused). Terminals count as open only
// once the tenant is known. Opening one from the UI (the auth gate, focus,
// leaving a page, the phone sheet) stays in the Workspace, which owns those.
export function useTerminals(terminalTenantId: string | null) {
  const [terminals, setTerminals] = useState<{ id: string; n: number }[]>([]);
  const [activeTerminal, setActiveTerminal] = useState<string | null>(null);
  const terminalSeq = useRef(0);
  const terminalsOpen = terminalTenantId !== null && terminals.length > 0;

  const addTerminal = () => {
    terminalSeq.current += 1;
    const term = {
      id: `terminal-${terminalSeq.current}`,
      n: terminalSeq.current,
    };
    setTerminals((open) => [...open, term]);
    setActiveTerminal(term.id);
  };
  const closeTerminal = (id: string) => {
    const rest = terminals.filter((term) => term.id !== id);
    setTerminals(rest);
    if (activeTerminal === id) setActiveTerminal(rest.at(-1)?.id ?? null);
  };
  const closeAllTerminals = () => {
    setTerminals([]);
    setActiveTerminal(null);
  };

  return {
    terminals,
    activeTerminal,
    setActiveTerminal,
    terminalsOpen,
    addTerminal,
    closeTerminal,
    closeAllTerminals,
  };
}
