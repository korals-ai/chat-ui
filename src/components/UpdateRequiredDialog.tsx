import { RefreshCw } from "lucide-react";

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

const keepOpen = (event: Event) => event.preventDefault();

// Blocks the app once the chat socket refused this build (close 4426): it
// cannot be dismissed, and its one action moves to a newer build. onUpdate
// is the page reload on the web; a store app passes its own.
export function UpdateRequiredDialog({ onUpdate }: { onUpdate: () => void }) {
  return (
    <Dialog open>
      <DialogContent
        hideClose
        data-testid="update-required"
        onEscapeKeyDown={keepOpen}
        onPointerDownOutside={keepOpen}
        onInteractOutside={keepOpen}
      >
        <DialogHeader>
          <DialogTitle>{t("shellUpdateRequiredTitle")}</DialogTitle>
          <DialogDescription>{t("shellUpdateRequiredBody")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={onUpdate}>
            <RefreshCw className="h-4 w-4" />
            {t("shellUpdateReload")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
