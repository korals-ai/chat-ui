import { create } from "zustand";

// How the Files section shows the workspace: a tree list, a grid of icons,
// or the whole window as a desktop.
export type ExplorerView = "tree" | "icons" | "desktop";

const KEY = "explorer.view";

function readStoredView(): ExplorerView {
  try {
    const stored = window.localStorage.getItem(KEY);
    return stored === "tree" || stored === "desktop" ? stored : "icons";
  } catch {
    return "icons";
  }
}

interface ExplorerViewStore {
  view: ExplorerView;
  setView: (view: ExplorerView) => void;
}

export const useExplorerView = create<ExplorerViewStore>((set) => ({
  view: readStoredView(),
  setView: (view) => {
    try {
      window.localStorage.setItem(KEY, view);
    } catch {
      // A browser that refuses storage still switches for this visit.
    }
    set({ view });
  },
}));
