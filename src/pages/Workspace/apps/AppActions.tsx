import { useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  MessageSquarePlus,
  MoreHorizontal,
  Play,
  Square,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { t } from "@/i18n";
import { appUrlHref } from "@/lib/appEmbed";
import { appFailed, type App } from "@/lib/apps";
import { useCopyToClipboard } from "@/lib/useCopyToClipboard";
import { cn } from "@/lib/utils";

import { changeAppRequest, fixAppRequest } from "./appAssistantRequest";
import type { AppChange } from "./useAppChange";

const MENU_ITEM_CLASS =
  "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 outline-none focus:bg-[var(--color-surface-2)] data-[disabled]:cursor-default data-[disabled]:opacity-50 pointer-coarse:min-h-[44px]";

export const TOUCH_BUTTON_CLASS =
  "pointer-coarse:h-[44px] pointer-coarse:min-w-[44px]";

const ICON_BUTTON_CLASS = "relative z-10 h-8 w-8 text-[var(--color-text-dim)]";

// An app's address is long and random: a row offers to copy or open it
// rather than printing it.
export function CopyAddressButton({
  app,
  className,
}: {
  app: App;
  className?: string;
}) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  return (
    <Button
      size="icon"
      variant="ghost"
      className={cn(ICON_BUTTON_CLASS, className)}
      aria-label={
        isCopied
          ? t("appsAddressCopied")
          : t("appsCopyAddressOf", { slug: app.slug })
      }
      title={isCopied ? t("appsAddressCopied") : t("appsCopyAddress")}
      onClick={() => void copyToClipboard(app.url)}
    >
      {isCopied ? (
        <Check className="h-4 w-4 text-[var(--color-success)]" aria-hidden />
      ) : (
        <Copy className="h-4 w-4" aria-hidden />
      )}
    </Button>
  );
}

export function AppActions({
  app,
  change,
  onAskAssistant,
  withDelete,
}: {
  app: App;
  change: AppChange;
  onAskAssistant: (text: string) => void;
  withDelete: boolean;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const stopped = app.desired_state === "stopped";
  const isPublic = app.access === "public";
  const failed = appFailed(app);

  return (
    <div className="relative z-10 flex shrink-0 items-center">
      <Button
        asChild
        size="icon"
        variant="ghost"
        className={cn(ICON_BUTTON_CLASS, "hidden sm:inline-flex")}
      >
        <a
          href={appUrlHref(app)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("appsOpenLabel", { slug: app.slug })}
          title={t("appsViewerNewTab")}
        >
          <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
      </Button>
      <CopyAddressButton app={app} className="hidden sm:inline-flex" />
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className={cn(ICON_BUTTON_CLASS, "pointer-coarse:size-[44px]")}
            aria-label={t("appsActionsFor", { slug: app.slug })}
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={4}
            className="z-50 min-w-[200px] rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-1 text-[13px] shadow-lg"
          >
            <DropdownMenu.Item
              className={MENU_ITEM_CLASS}
              onSelect={() =>
                onAskAssistant(
                  failed ? fixAppRequest(app) : changeAppRequest(app),
                )
              }
            >
              <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden />
              {failed
                ? t("appsFixWithAssistant")
                : t("appsChangeWithAssistant")}
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={cn(MENU_ITEM_CLASS, "sm:hidden")}
              onSelect={() =>
                window.open(appUrlHref(app), "_blank", "noopener,noreferrer")
              }
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              {t("appsViewerNewTab")}
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="my-1 h-px bg-[var(--color-border)]" />
            <DropdownMenu.Item
              className={MENU_ITEM_CLASS}
              disabled={change.pending}
              onSelect={() => change.run({ kind: stopped ? "start" : "stop" })}
            >
              {stopped ? (
                <Play className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <Square className="h-3.5 w-3.5" aria-hidden />
              )}
              {stopped ? t("appsStart") : t("appsStop")}
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={MENU_ITEM_CLASS}
              disabled={change.pending}
              onSelect={() =>
                change.run({
                  kind: "access",
                  access: isPublic ? "private" : "public",
                })
              }
            >
              {isPublic ? (
                <Lock className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <Globe className="h-3.5 w-3.5" aria-hidden />
              )}
              {isPublic ? t("appsMakePrivate") : t("appsMakePublic")}
            </DropdownMenu.Item>
            {withDelete && (
              <DropdownMenu.Item
                className={cn(
                  MENU_ITEM_CLASS,
                  "text-[var(--color-destructive)]",
                )}
                disabled={change.pending}
                onSelect={() => setConfirmOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                {t("appsDelete")}
              </DropdownMenu.Item>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {withDelete && (
        <DeleteAppDialog
          app={app}
          change={change}
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
        />
      )}
    </div>
  );
}

export function DeleteAppDialog({
  app,
  change,
  open,
  onOpenChange,
  onDeleted,
}: {
  app: App;
  change: AppChange;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t("appsDeleteConfirm", { slug: app.slug })}
          </DialogTitle>
          <DialogDescription>{t("appsDeleteHint")}</DialogDescription>
        </DialogHeader>
        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            className={TOUCH_BUTTON_CLASS}
            onClick={() => onOpenChange(false)}
          >
            {t("shellCancel")}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            className={TOUCH_BUTTON_CLASS}
            disabled={change.pending}
            onClick={() => {
              onOpenChange(false);
              change.run({ kind: "delete" }, () => onDeleted?.());
            }}
          >
            {t("appsDelete")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ChangeFeedback({ change }: { change: AppChange }) {
  if (change.error)
    return (
      <p role="alert" className="text-[12px] text-[var(--color-destructive)]">
        {change.error}
      </p>
    );
  if (change.notice)
    return (
      <p role="status" className="text-[12px] text-[var(--color-text-dim)]">
        {change.notice}
      </p>
    );
  return null;
}
