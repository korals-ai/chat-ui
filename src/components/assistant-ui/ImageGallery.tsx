// Copied from assistant-ui/assistant-ui packages/ui/src/components/react/assistant-ui/elements/image-gallery.tsx at @assistant-ui/react@0.15.32
// ImageGallery (grid of tiles, "+N" on the last, lightbox with previous/next, arrow keys and "i / N")
// Changed: takes workspace FileOps, not GalleryImage {src, alt, caption, source}; maxVisible is fixed at 6 and there is no onOpen.
// Changed: each tile fetches its file itself (useObjectUrl), only once scrolled near (useNearViewport), never past the preview size cap.
// Changed: the lightbox offers download and "open in viewer" (openFileBus) instead of the source link.
// Changed: strings go through t(); arrows follow the install direction (uiDir); surfaces use the app tokens.
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FolderOpen,
  ImageOff,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/Dialog";
import { t, uiDir } from "@/i18n";
import type { FileOp } from "@/lib/fileOps";
import { openFileInViewer } from "@/lib/openFileBus";
import { cn } from "@/lib/utils";
import { useObjectUrl } from "@/lib/useObjectUrl";
import {
  IMAGE_MAX_PREVIEW_BYTES,
  formatBytes,
} from "@/pages/Workspace/viewers/previewLimits";

const MAX_VISIBLE = 6;

interface Loaded {
  url: string;
  sizeBytes: number | null;
  dims?: { w: number; h: number };
}

export function ImageGallery({ images }: { images: readonly FileOp[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [loaded, setLoaded] = useState<Record<string, Loaded>>({});
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const remember = useCallback((path: string, next: Partial<Loaded>) => {
    setLoaded((all) => {
      const merged = { ...all[path], ...next } as Loaded;
      return { ...all, [path]: merged };
    });
  }, []);

  if (images.length === 0) return null;
  const visible = images.slice(0, MAX_VISIBLE);
  const single = images.length === 1;

  return (
    <span
      data-slot="image-gallery"
      className={cn(
        "my-1.5 grid gap-1.5",
        single
          ? "w-[min(320px,100%)] grid-cols-1"
          : "w-[min(448px,100%)] grid-cols-2 sm:grid-cols-3",
      )}
    >
      {visible.map((image, i) => (
        <GalleryTile
          key={image.path}
          image={image}
          more={
            i === visible.length - 1 && images.length > visible.length
              ? images.length - visible.length
              : 0
          }
          onLoaded={remember}
          onOpen={(trigger) => {
            triggerRef.current = trigger;
            setActive(i);
          }}
        />
      ))}
      {active !== null && (
        <Lightbox
          images={images}
          index={active}
          loaded={loaded}
          onLoaded={remember}
          onShow={setActive}
          onClose={() => {
            setActive(null);
            const trigger = triggerRef.current;
            // After the dialog's own focus scope has let go.
            requestAnimationFrame(() => trigger?.focus());
          }}
        />
      )}
    </span>
  );
}

function useNearViewport<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [near, setNear] = useState(
    () => typeof IntersectionObserver === "undefined",
  );
  useEffect(() => {
    if (near) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return { ref, near };
}

function GalleryTile({
  image,
  more,
  onLoaded,
  onOpen,
}: {
  image: FileOp;
  more: number;
  onLoaded: (path: string, next: Partial<Loaded>) => void;
  onOpen: (trigger: HTMLButtonElement) => void;
}) {
  const { ref, near } = useNearViewport<HTMLButtonElement>();
  const [decodeFailed, setDecodeFailed] = useState(false);
  const { url, error, oversized, sizeBytes } = useObjectUrl(image.path, {
    enabled: near,
    maxBytes: IMAGE_MAX_PREVIEW_BYTES,
  });

  useEffect(() => {
    if (url) onLoaded(image.path, { url, sizeBytes });
  }, [url, sizeBytes, image.path, onLoaded]);

  const failed = Boolean(error) || oversized || decodeFailed;
  return (
    <button
      ref={ref}
      type="button"
      title={image.path}
      aria-label={t("openImageName", { name: image.name })}
      onClick={(event) =>
        failed ? openFileInViewer(image.path) : onOpen(event.currentTarget)
      }
      className="group relative block aspect-video overflow-hidden rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] outline-none transition-transform duration-150 hover:scale-[1.01] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] active:scale-[0.98] motion-reduce:transition-none"
    >
      {failed ? (
        <span className="flex size-full flex-col items-center justify-center gap-1 px-2 text-[var(--color-text-dim)]">
          <ImageOff aria-hidden className="size-5" />
          <bdi className="max-w-full truncate text-caption">{image.name}</bdi>
        </span>
      ) : url ? (
        <img
          src={url}
          alt={image.name}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth && img.naturalHeight)
              onLoaded(image.path, {
                dims: { w: img.naturalWidth, h: img.naturalHeight },
              });
          }}
          onError={() => setDecodeFailed(true)}
          className="size-full object-cover object-top"
        />
      ) : (
        <span className="block size-full animate-pulse bg-[var(--color-surface)] motion-reduce:animate-none" />
      )}
      {more > 0 && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-lg font-medium text-white">
          +{more}
        </span>
      )}
    </button>
  );
}

function Lightbox({
  images,
  index,
  loaded,
  onLoaded,
  onShow,
  onClose,
}: {
  images: readonly FileOp[];
  index: number;
  loaded: Record<string, Loaded>;
  onLoaded: (path: string, next: Partial<Loaded>) => void;
  onShow: (index: number) => void;
  onClose: () => void;
}) {
  const image = images[index]!;
  const known = loaded[image.path];
  const fetched = useObjectUrl(image.path, {
    enabled: !known,
    maxBytes: IMAGE_MAX_PREVIEW_BYTES,
  });
  const url = known?.url ?? fetched.url;
  const sizeBytes = known?.sizeBytes ?? fetched.sizeBytes;
  const failed = !url && (Boolean(fetched.error) || fetched.oversized);
  const rtl = uiDir() === "rtl";

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const back = rtl ? "ArrowRight" : "ArrowLeft";
      const forward = rtl ? "ArrowLeft" : "ArrowRight";
      if (event.key === back && index > 0) {
        event.preventDefault();
        onShow(index - 1);
      } else if (event.key === forward && index < images.length - 1) {
        event.preventDefault();
        onShow(index + 1);
      }
    };
    // The dialog stops keydown propagation, so only a capture listener sees the arrows.
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [images.length, index, onShow, rtl]);

  const meta = [
    known?.dims && `${known.dims.w}×${known.dims.h}`,
    sizeBytes != null && formatBytes(sizeBytes),
  ]
    .filter(Boolean)
    .join(" · ");
  const navButton =
    "grid size-8 shrink-0 place-items-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] disabled:pointer-events-none disabled:opacity-30";

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-w-[min(56rem,calc(100%-2rem))] flex-col gap-3 p-3 pt-11">
        <DialogTitle className="sr-only">
          {t("imageOfCount", { i: index + 1, n: images.length })}
        </DialogTitle>
        <div className="flex min-h-[12rem] items-center justify-center">
          {failed ? (
            <ImageOff
              aria-hidden
              className="size-8 text-[var(--color-text-dim)]"
            />
          ) : url ? (
            <img
              src={url}
              alt={image.name}
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth && img.naturalHeight)
                  onLoaded(image.path, {
                    url,
                    sizeBytes,
                    dims: { w: img.naturalWidth, h: img.naturalHeight },
                  });
              }}
              className="max-h-[75vh] max-w-full object-contain"
            />
          ) : (
            <span className="block h-48 w-full animate-pulse rounded bg-[var(--color-surface-2)] motion-reduce:animate-none" />
          )}
        </div>
        <div className="flex min-w-0 items-center gap-2 text-[12px]">
          {images.length > 1 && (
            <button
              type="button"
              aria-label={t("previousImage")}
              disabled={index === 0}
              onClick={() => onShow(index - 1)}
              className={navButton}
            >
              <ChevronLeft aria-hidden className="ui-flip-rtl size-4" />
            </button>
          )}
          <span className="flex min-w-0 flex-1 items-baseline gap-2">
            <bdi className="truncate text-[var(--color-text)]">
              {image.name}
            </bdi>
            {meta && (
              <span className="shrink-0 tabular-nums text-[var(--color-text-dim)]">
                {meta}
              </span>
            )}
          </span>
          {images.length > 1 && (
            <span className="shrink-0 tabular-nums text-[var(--color-text-dim)]">
              {t("imageCounter", { i: index + 1, n: images.length })}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              openFileInViewer(image.path);
            }}
            aria-label={t("openNameInViewer", { name: image.name })}
            title={t("openInViewerShort")}
            className={navButton}
          >
            <FolderOpen aria-hidden className="size-4" />
          </button>
          {url && (
            <a
              href={url}
              download={image.name}
              aria-label={`${t("download")} ${image.name}`}
              title={t("download")}
              className={navButton}
            >
              <Download aria-hidden className="size-4" />
            </a>
          )}
          {images.length > 1 && (
            <button
              type="button"
              aria-label={t("nextImage")}
              disabled={index === images.length - 1}
              onClick={() => onShow(index + 1)}
              className={navButton}
            >
              <ChevronRight aria-hidden className="ui-flip-rtl size-4" />
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
