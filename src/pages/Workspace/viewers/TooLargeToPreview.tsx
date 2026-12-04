import { useState } from "react";
import { Download, FileText, FileWarning, Loader2 } from "lucide-react";

import { t } from "@/i18n";
import { downloadFile } from "@/lib/downloadFile";
import { logger } from "@/lib/log";
import type { FileNode } from "@/types";

import { formatBytes } from "./previewLimits";

const log = logger("TooLargeToPreview");

export function TooLargeToPreview({
  file,
  limitBytes,
  actualBytes,
}: {
  file: FileNode;
  limitBytes: number;
  actualBytes?: number;
}) {
  const size = actualBytes ?? file.size;

  return (
    <div className="flex h-full w-full items-center justify-center bg-[var(--color-background)] p-6">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <FileWarning className="h-8 w-8 text-[var(--color-text-dim)]" />
        <div
          className="text-sm font-medium text-[var(--color-text)]"
          dir="auto"
        >
          {file.name}
        </div>
        <div className="text-xs text-[var(--color-text-dim)]">
          {t("viewersTooLargeToPreview", {
            size: formatBytes(size),
            limit: formatBytes(limitBytes),
          })}
        </div>
        <DownloadButton file={file} className="mt-1" />
      </div>
    </div>
  );
}

export function NoPreview({ file }: { file: FileNode }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[var(--color-background)] p-6">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <FileText className="h-8 w-8 text-[var(--color-text-dim)]" />
        <div
          className="text-sm font-medium text-[var(--color-text)]"
          dir="auto"
        >
          {file.name}
        </div>
        <div className="text-xs text-[var(--color-text-dim)]">
          {formatBytes(file.size)}
        </div>
        <div className="text-xs text-[var(--color-text-dim)]" dir="auto">
          {t("noPreview")}
        </div>
        <DownloadButton file={file} className="mt-1" />
      </div>
    </div>
  );
}

export function DownloadButton({
  file,
  className = "",
  label = t("download"),
}: {
  file: FileNode;
  className?: string;
  label?: string;
}) {
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    setDownloading(true);
    try {
      await downloadFile(file.path, file.name);
    } catch (error) {
      log.error("Download failed:", error);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      onClick={() => void download()}
      disabled={downloading}
      className={`flex shrink-0 items-center gap-1.5 rounded border border-[var(--color-border)] px-3 py-1.5 text-xs text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface-2)] disabled:opacity-50 ${className}`}
    >
      {downloading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Download className="h-3.5 w-3.5" />
      )}
      <span>{label}</span>
    </button>
  );
}

export function PreviewResolving() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[var(--color-background)]">
      <div className="flex items-center gap-2 text-xs text-[var(--color-text-dim)]">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span>{t("viewersLoadingFileInfo")}</span>
      </div>
    </div>
  );
}
