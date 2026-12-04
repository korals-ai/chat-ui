import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

import { t } from "@/i18n";
import type { FileNode } from "@/types";

import { DownloadButton } from "./TooLargeToPreview";

// A preview the server already has, or makes in under a second, appears with
// no message flashing first.
const PREVIEW_WAITING_QUIET_MS = 1000;

/** While the server makes a preview: a quiet "Opening…", and the same corner
 * download the opened viewer has. */
export function PreviewWaiting({ file }: { file: FileNode }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShown(true), PREVIEW_WAITING_QUIET_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className="relative flex h-full w-full items-center justify-center bg-[var(--color-background)] p-6"
      data-testid="preview-waiting"
    >
      <div className="absolute end-2 top-2 rounded bg-[var(--color-background)]">
        <DownloadButton file={file} />
      </div>
      {shown && (
        <div className="flex flex-col items-center gap-2 text-center text-xs text-[var(--color-text-dim)]">
          <div className="flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>{t("viewersPreviewOpening")}</span>
          </div>
        </div>
      )}
    </div>
  );
}
