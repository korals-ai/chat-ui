// Copied from assistant-ui/assistant-ui packages/ui/src/components/react/assistant-ui/elements/message-attachment.tsx at c21c46d0cdef039ec1377eefa3f01507df22453c
// MessageAttachments (the received-files design: the document/file icon row)
// Changed: renamed FileCards; takes the workspace files a reply wrote (FileOp) instead of MessageAttachmentItem, and opens each in the viewer (openFileBus) instead of an onOpen prop.
// Changed: only the icon row is kept (images show in the reply's ImageGallery), with the file type icon of the Files list instead of FileText/Paperclip.
// Changed: the second line is the file's folder in the team files, not a size and page count; the name and folder take their own direction.
// Changed: the surfaces (field, mono) and the half-pixel name size become the app tokens and type steps; no "use client".
import type { ComponentProps } from "react";

import { t } from "@/i18n";
import { dirnameOf } from "@/lib/chatInsert";
import type { FileOp } from "@/lib/fileOps";
import { openFileInViewer } from "@/lib/openFileBus";
import { cn } from "@/lib/utils";
import { FileTypeIcon } from "@/pages/Workspace/fileIcons";

export function FileCards({
  files,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  files: readonly FileOp[];
}) {
  if (files.length === 0) return null;
  return (
    <div
      data-slot="file-cards"
      role="group"
      aria-label={t("chatFileCardsLabel")}
      className={cn("my-1.5 flex w-full max-w-sm flex-col gap-1.5", className)}
      {...props}
    >
      {files.map((file) => {
        const folder = dirnameOf(file.path);
        return (
          <button
            key={file.path}
            type="button"
            title={file.path}
            aria-label={t("chatFileCardOpen", { name: file.name })}
            onClick={() => openFileInViewer(file.path)}
            className="flex w-full items-center gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-start transition-colors duration-150 hover:bg-[var(--color-hover)] active:bg-[var(--color-hover)]"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background/70 text-muted-foreground">
              <FileTypeIcon name={file.name} className="size-4" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span dir="auto" className="truncate text-sm text-foreground/90">
                {file.name}
              </span>
              <span
                dir="auto"
                className="truncate text-caption text-muted-foreground"
              >
                {folder === "" ? t("chatFileCardTeamFiles") : folder}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
