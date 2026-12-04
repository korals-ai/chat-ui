import { UserMessageText } from "@/components/assistant-ui/UserMessageText";
import { t } from "@/i18n";
import { detectDir } from "@/lib/detectDir";

// The user's first message, shown the moment it is submitted and until the
// thread holds the server's copy: creating the chat, waking the workspace and
// opening the session can take seconds, and an empty screen reads as unsent.
export function PendingUserBubble({ text }: { text: string }) {
  return (
    <div
      data-testid="pending-user-message"
      className="fade-in slide-in-from-bottom-1 flex animate-in flex-col items-end gap-1 duration-150"
    >
      <div
        dir={detectDir(text)}
        className="wrap-break-word max-w-[85%] rounded-xl rounded-ee-sm bg-[var(--color-user-bubble)] px-3 py-1.5 text-lead leading-[1.75] text-foreground rtl:text-lead-rtl rtl:leading-[1.85]"
      >
        <UserMessageText text={text} />
      </div>
      <span
        role="status"
        className="animate-pulse text-caption text-[var(--color-text-dim)]"
      >
        {t("sendingFirstMessage")}
      </span>
    </div>
  );
}
