import { create } from "zustand";

const KEY = "notify.turnComplete";

function detectInitialEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(KEY) === "true";
}

interface NotificationPrefsStore {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

export const useNotificationPrefs = create<NotificationPrefsStore>((set) => ({
  enabled: detectInitialEnabled(),
  setEnabled: (enabled) => {
    window.localStorage.setItem(KEY, enabled ? "true" : "false");
    set({ enabled });
  },
}));
