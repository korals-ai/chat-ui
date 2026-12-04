import { t } from "@/i18n";
import { useNotificationPrefs } from "@/lib/notificationPrefs";
import { product } from "@/lib/runtimeConfig";
import type { TurnCompleteEvent } from "@/types/agentBridge";

type EnableOutcome = "enabled" | "denied" | "unsupported";

function notificationsSupported(): boolean {
  return typeof Notification !== "undefined";
}

export function notificationsBlocked(): boolean {
  return notificationsSupported() && Notification.permission === "denied";
}

export async function enableTurnCompleteNotifications(): Promise<EnableOutcome> {
  if (!notificationsSupported()) return "unsupported";
  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();
  const granted = permission === "granted";
  useNotificationPrefs.getState().setEnabled(granted);
  return granted ? "enabled" : "denied";
}

export function disableTurnCompleteNotifications(): void {
  useNotificationPrefs.getState().setEnabled(false);
}

interface TurnCompleteNotificationArgs {
  chatId: string;
  event: TurnCompleteEvent;
  chatName: string | null;
  onOpenChat: (chatId: string) => void;
}

export function maybeNotifyTurnComplete(
  args: TurnCompleteNotificationArgs,
): boolean {
  if (!useNotificationPrefs.getState().enabled) return false;
  if (!notificationsSupported()) return false;
  if (Notification.permission !== "granted") return false;
  if (isTabFocused()) return false;
  const brand = product();
  let notification: Notification;
  try {
    notification = new Notification(
      args.chatName ?? (brand.name || t("chat")),
      {
        body: args.event.is_error
          ? t("chatNotifyEndedWithError")
          : t("chatNotifyFinished"),
        tag: `turn-complete:${args.chatId}`,
        icon: brand.faviconUrl || brand.logoUrl || undefined,
      },
    );
  } catch {
    return false;
  }
  notification.onclick = () => {
    window.focus();
    args.onOpenChat(args.chatId);
    notification.close();
  };
  return true;
}

function isTabFocused(): boolean {
  if (typeof document === "undefined") return true;
  if (document.visibilityState === "hidden") return false;
  return typeof document.hasFocus === "function" ? document.hasFocus() : true;
}
