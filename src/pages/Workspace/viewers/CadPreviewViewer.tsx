import { useEffect, useState, type ReactNode } from "react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";

import { api } from "@/lib/api";
import type { FileNode } from "@/types";

import { PreviewWaiting } from "./PreviewWaiting";
import { DownloadButton } from "./TooLargeToPreview";
import { usePreview } from "./usePreview";
import ViewerError from "./ViewerError";

/** A drawing as the workspace drew it (one SVG), panned and zoomed in place. The
 * DXF itself stays on the server; when no preview can be had, `fallback` (the
 * in-browser DXF viewer) takes over as before. */
export default function CadPreviewViewer({
  file,
  fallback,
}: {
  file: FileNode;
  fallback: ReactNode;
}) {
  const preview = usePreview(file.path);
  if (preview.phase === "unavailable") return <>{fallback}</>;
  if (preview.phase === "waiting") return <PreviewWaiting file={file} />;
  return (
    <Drawing
      file={file}
      previewKey={preview.answer.key}
      entry={preview.answer.entry}
    />
  );
}

function Drawing({
  file,
  previewKey,
  entry,
}: {
  file: FileNode;
  previewKey: string;
  entry: string;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let created: string | null = null;
    api
      .fetchPreviewFile(previewKey, entry)
      .then((blob) => {
        if (cancelled) return;
        created = URL.createObjectURL(blob);
        setUrl(created);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [previewKey, entry]);

  if (error) return <ViewerError message={error} path={file.path} />;
  if (!url) return <PreviewWaiting file={file} />;
  return (
    <div
      className="relative h-full w-full bg-[var(--color-background)]"
      data-testid="cad-preview"
    >
      <TransformWrapper minScale={0.5} maxScale={64} centerOnInit>
        <TransformComponent
          wrapperClass="!h-full !w-full"
          contentClass="!h-full !w-full"
        >
          <img
            src={url}
            alt={file.name}
            className="h-full w-full object-contain"
            draggable={false}
          />
        </TransformComponent>
      </TransformWrapper>
      <div className="absolute end-2 top-2 rounded bg-[var(--color-background)]">
        <DownloadButton file={file} />
      </div>
    </div>
  );
}
