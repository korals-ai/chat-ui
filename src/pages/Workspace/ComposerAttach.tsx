import { useRef } from "react";
import { Plus } from "lucide-react";

import { useCurrentChatActor } from "@/hooks/useChatActor";
import { useComposerAttachmentsContext } from "@/lib/composerAttachmentsContext";
import { filesToUploads } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";
import { useUploadAndAttach, type AttachedItem } from "./useUploadAndAttach";

function AttachButton({
  disabled,
  onPick,
  requireAuth,
}: {
  disabled: boolean;
  onPick: (files: File[]) => void;
  requireAuth?: () => boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  return (
    <>
      <button
        type="button"
        aria-label={t("chatAttachFile")}
        title={t("chatAttachFile")}
        onClick={() => {
          if (requireAuth && !requireAuth()) return;
          fileInputRef.current?.click();
        }}
        disabled={disabled}
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
          "text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]",
          "disabled:opacity-40",
        )}
      >
        <Plus className="h-4 w-4" />
      </button>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          if (picked.length) onPick(picked);
          if (e.target) e.target.value = "";
        }}
      />
    </>
  );
}

interface Props {
  onAttach: (...items: AttachedItem[]) => void;
  requireAuth?: () => boolean;
}

export function ComposerAttach({ onAttach, requireAuth }: Props) {
  const upload = useUploadAndAttach(onAttach);
  return (
    <>
      <AttachButton
        disabled={upload.isPending}
        onPick={(files) => upload.mutate(filesToUploads(files, ""))}
        requireAuth={requireAuth}
      />
      {upload.conflictDialog}
    </>
  );
}

export function ComposerAttachAui() {
  const ctx = useComposerAttachmentsContext();
  const actor = useCurrentChatActor();
  const upload = useUploadAndAttach((...items) => {
    if (!ctx) return;
    ctx.add(...items);
  });
  return (
    <>
      <AttachButton
        disabled={upload.isPending || !actor.canAct}
        onPick={(files) => upload.mutate(filesToUploads(files, ""))}
      />
      {upload.conflictDialog}
    </>
  );
}
