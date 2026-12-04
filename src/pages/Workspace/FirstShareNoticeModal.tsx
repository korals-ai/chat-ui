import { useEffect, useState } from "react";
import { Users } from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { t } from "@/i18n";
import {
  dismissFirstShareNotice,
  subscribeFirstShareNotice,
} from "@/lib/firstShareNotice";

export default function FirstShareNoticeModal() {
  const [open, setOpen] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(
    () =>
      subscribeFirstShareNotice(() => {
        setDontShowAgain(false);
        setOpen(true);
      }),
    [],
  );

  const close = () => {
    dismissFirstShareNotice(dontShowAgain);
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogContent hideClose>
        <DialogHeader>
          <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-accent)]/10 text-[var(--color-accent)]">
            <Users className="h-5 w-5" />
          </span>
          <DialogTitle>{t("filesFirstShareTitle")}</DialogTitle>
          <DialogDescription>{t("filesFirstShareBody")}</DialogDescription>
        </DialogHeader>

        <label className="flex cursor-pointer select-none items-center gap-2 text-xs text-[var(--color-text-dim)]">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(e) => setDontShowAgain(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-[var(--color-border)]"
          />
          {t("filesFirstShareDontShowAgain")}
        </label>

        <DialogFooter>
          <Button type="button" size="sm" onClick={close}>
            {t("filesFirstShareGotIt")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
