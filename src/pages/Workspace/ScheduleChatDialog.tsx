import { CalendarClock } from "lucide-react";
import { lazy, Suspense, useState } from "react";

import { Dialog, DialogContent } from "@/components/ui/Dialog";
import { t } from "@/i18n";
import type { TimelineItem } from "@/lib/chatSessionPool";
import { chatHasMessage, chatTask } from "@/lib/scheduleFromChat";
import type { Visibility } from "@/types";

import { LayoutButton } from "./LayoutControls";

// The form loads with the dialog, not with the app's first paint.
const ScheduleChatForm = lazy(() => import("./ScheduleChatForm"));

// The open chat's header button: a scheduled run pre-filled from this chat
// (its title, its first message as the task, its visibility).
export function ScheduleChatButton({
  chatName,
  visibility,
  timeline,
  historyComplete,
}: {
  chatName: string;
  visibility: Visibility | undefined;
  timeline: readonly TimelineItem[];
  /** False while older messages are still to page in. */
  historyComplete: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (!chatHasMessage(timeline)) return null;
  return (
    <>
      <LayoutButton
        label={t("chatScheduleThisChat")}
        onClick={() => setOpen(true)}
      >
        <CalendarClock />
      </LayoutButton>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          {open && (
            <Suspense fallback={null}>
              <ScheduleChatForm
                name={chatName}
                prompt={chatTask(timeline, historyComplete)}
                visibility={visibility ?? "team"}
                onClose={() => setOpen(false)}
              />
            </Suspense>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
