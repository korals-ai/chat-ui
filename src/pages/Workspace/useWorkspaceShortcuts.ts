import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";

// The Workspace page's keyboard shortcuts: Escape leaves Focus, Cmd/Ctrl+B
// toggles the sidebar, +N starts a new chat, +K opens chat search.
export function useWorkspaceShortcuts({
  focusMode,
  setFocusMode,
  setSidebarOpen,
  setSearchDialogOpen,
  onNewChat,
}: {
  focusMode: boolean;
  setFocusMode: Dispatch<SetStateAction<boolean>>;
  setSidebarOpen: Dispatch<SetStateAction<boolean>>;
  setSearchDialogOpen: Dispatch<SetStateAction<boolean>>;
  onNewChat: () => void;
}): void {
  const focusModeRef = useRef(focusMode);
  useEffect(() => {
    focusModeRef.current = focusMode;
  }, [focusMode]);

  useEffect(() => {
    // `code`, not `key`: with a non-Latin layout (Arabic, Hebrew, …) or Option on
    // macOS, `key` is a different character and the shortcut would miss.
    const onKey = (e: KeyboardEvent) => {
      // A dialog, menu or the browser view already used this key.
      if (e.defaultPrevented) return;
      const mod = e.metaKey || e.ctrlKey;
      if (e.key === "Escape" && focusModeRef.current) {
        setFocusMode(false);
      } else if (mod && e.code === "KeyB") {
        e.preventDefault();
        setSidebarOpen((o) => !o);
      } else if (mod && e.code === "KeyN") {
        e.preventDefault();
        onNewChat();
      } else if (mod && e.code === "KeyK") {
        e.preventDefault();
        setSearchDialogOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNewChat, setFocusMode, setSidebarOpen, setSearchDialogOpen]);
}
