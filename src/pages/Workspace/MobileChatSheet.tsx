import { useState, type ReactNode } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

// The phone's chat over an open file or browser. `children` is the same chat
// surface the workspace shows without a viewer, so the new-chat error and
// the browser control behave the same in both places.
export function MobileChatSheet({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const [hasOpened, setHasOpened] = useState(open);
  if (open && !hasOpened) setHasOpened(true);

  return (
    <>
      {}
      <div
        className={
          "absolute inset-0 z-40 flex flex-col overflow-hidden bg-[var(--color-surface)] transition-transform duration-200 ease-out " +
          (open ? "translate-y-0" : "pointer-events-none translate-y-full")
        }
        aria-hidden={!open}
      >
        <div className="flex h-9 shrink-0 items-center justify-between px-2">
          {}
          <div className="flex flex-1 justify-center">
            <span className="block h-1 w-10 rounded-full bg-[var(--color-text-dim)]/40" />
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={() => onOpenChange(false)}
            aria-label={t("closeChat")}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="min-h-0 flex-1">{hasOpened && children}</div>
      </div>
    </>
  );
}
