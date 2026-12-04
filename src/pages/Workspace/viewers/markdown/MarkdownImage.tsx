import { t } from "@/i18n";
import { useObjectUrl } from "@/lib/useObjectUrl";
import { IMAGE_MAX_PREVIEW_BYTES } from "../previewLimits";

import { resolveMarkdownHref } from "./resolveMarkdownHref";

export default function MarkdownImage({
  src,
  alt,
  title,
  fromPath,
}: {
  src: string;
  alt: string;
  title?: string;
  fromPath: string;
}) {
  const target = resolveMarkdownHref(src, fromPath);

  if (target.kind === "external")
    return <ExternalImage src={target.url} alt={alt} title={title} />;
  if (target.kind !== "workspace")
    return <span className="text-[var(--color-text-dim)]">{alt}</span>;

  return <WorkspaceImage path={target.path} alt={alt} title={title} />;
}

function ExternalImage({
  src,
  alt,
  title,
}: {
  src: string;
  alt: string;
  title?: string;
}) {
  return (
    <img
      src={src}
      alt={alt}
      title={title}
      className="my-3 h-auto max-w-full rounded-lg border border-[var(--color-border)]"
    />
  );
}

function WorkspaceImage({
  path,
  alt,
  title,
}: {
  path: string;
  alt: string;
  title?: string;
}) {
  const { url, error, oversized } = useObjectUrl(path, {
    maxBytes: IMAGE_MAX_PREVIEW_BYTES,
  });

  if (error || oversized)
    return (
      <span className="my-3 inline-block rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-dim)]">
        {oversized
          ? t("viewersImageTooLarge", { name: alt || path })
          : t("viewersImageNotFound", { name: alt || path })}
      </span>
    );

  if (!url)
    return (
      <span className="text-xs text-[var(--color-text-dim)]">
        {t("viewersImageLoading", { name: alt || path })}
      </span>
    );

  return (
    <img
      src={url}
      alt={alt}
      title={title}
      className="my-3 h-auto max-w-full rounded-lg border border-[var(--color-border)]"
    />
  );
}
