import { useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal, Pencil, Play, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { t } from "@/i18n";
import {
  useDeleteSchedule,
  useScheduleAction,
  type Schedule,
} from "@/lib/schedules";
import { cn } from "@/lib/utils";

const MENU_ITEM_CLASS =
  "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 outline-none focus:bg-[var(--color-surface-2)]";

export function ScheduleActions({
  schedule,
  onEditInChat,
  onDeleted,
}: {
  schedule: Schedule;
  onEditInChat: (schedule: Schedule) => void;
  onDeleted?: () => void;
}) {
  const action = useScheduleAction();
  const remove = useDeleteSchedule();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const active = !schedule.paused;
  const error = action.error ?? remove.error;

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <div className="flex items-center gap-1">
        <button
          type="button"
          role="switch"
          aria-checked={active}
          aria-label={t("shellScheduleToggle", { name: schedule.name })}
          disabled={action.isPending}
          onClick={() => {
            setNotice(null);
            action.mutate({
              scheduleId: schedule.id,
              action: active ? "pause" : "resume",
            });
          }}
          className={cn(
            "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] disabled:opacity-50",
            active ? "bg-[var(--color-accent)]" : "bg-[var(--color-border)]",
          )}
        >
          <span
            className={cn(
              "inline-block h-4 w-4 rounded-full bg-white shadow transition-transform",
              active ? "translate-x-4" : "translate-x-0.5",
            )}
          />
        </button>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8"
              aria-label={t("shellScheduleActionsFor", { name: schedule.name })}
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={4}
              className="z-50 min-w-[180px] rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-1 text-[13px] shadow-lg"
            >
              <DropdownMenu.Item
                className={MENU_ITEM_CLASS}
                disabled={action.isPending}
                onSelect={() => {
                  setNotice(null);
                  action.mutate(
                    { scheduleId: schedule.id, action: "run-now" },
                    {
                      onSuccess: () => setNotice(t("shellScheduleRunStarted")),
                    },
                  );
                }}
              >
                <Play className="h-3.5 w-3.5" />
                {t("shellScheduleRunNow")}
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className={MENU_ITEM_CLASS}
                onSelect={() => onEditInChat(schedule)}
              >
                <Pencil className="h-3.5 w-3.5" />
                {t("shellScheduleEditInChat")}
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className={cn(MENU_ITEM_CLASS, "text-red-600")}
                onSelect={() => setConfirmOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t("shellDelete")}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
      {error && (
        <p role="alert" className="text-caption text-red-600">
          {error.detail ?? error.message}
        </p>
      )}
      {notice && !error && (
        <p role="status" className="text-caption text-[var(--color-text-dim)]">
          {notice}
        </p>
      )}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("shellScheduleDeleteConfirm", { name: schedule.name })}
            </DialogTitle>
            <DialogDescription>
              {t("shellScheduleDeleteHint")}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmOpen(false)}
            >
              {t("shellCancel")}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={remove.isPending}
              onClick={() =>
                remove.mutate(schedule.id, {
                  onSuccess: () => {
                    setConfirmOpen(false);
                    onDeleted?.();
                  },
                  onError: () => setConfirmOpen(false),
                })
              }
            >
              {t("shellDelete")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
