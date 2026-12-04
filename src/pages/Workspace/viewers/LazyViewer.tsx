import { Loader2 } from "lucide-react";
import { lazy, Suspense, type ReactNode } from "react";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { t } from "@/i18n";
import type { FileNode } from "@/types";

import { DXF_MAX_PREVIEW_BYTES } from "./previewLimits";
import { PreviewResolving, TooLargeToPreview } from "./TooLargeToPreview";
import ViewerError from "./ViewerError";
import {
  loadCadPreviewViewer,
  loadCsvGrid,
  loadDxfViewer,
  loadPdfViewer,
} from "./viewerChunks";

export const PdfViewer = lazy(loadPdfViewer);
export const CsvGrid = lazy(loadCsvGrid);
const DxfViewer = lazy(loadDxfViewer);
export const CadPreviewViewer = lazy(loadCadPreviewViewer);

/** The in-browser DXF viewer, which downloads the drawing: what a DXF gets when
 * the server makes no preview of it. */
export function DxfInBrowser({ file }: { file: FileNode }) {
  if (file.sizeUnknown) return <PreviewResolving />;
  if (file.size > DXF_MAX_PREVIEW_BYTES)
    return <TooLargeToPreview file={file} limitBytes={DXF_MAX_PREVIEW_BYTES} />;
  return <DxfViewer file={file} />;
}

export function LazyViewer({
  path,
  children,
}: {
  path?: string;
  children: ReactNode;
}) {
  return (
    <ErrorBoundary
      fallback={({ error }) => (
        <ViewerError message={error.message} path={path} />
      )}
    >
      <Suspense fallback={<LoadingViewer />}>{children}</Suspense>
    </ErrorBoundary>
  );
}

function LoadingViewer() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[var(--color-background)]">
      <div className="flex items-center gap-2 text-xs text-[var(--color-text-dim)]">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span>{t("viewersLoadingViewer")}</span>
      </div>
    </div>
  );
}
