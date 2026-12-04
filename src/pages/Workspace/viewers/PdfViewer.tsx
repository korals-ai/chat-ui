import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Document as PdfDoc, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

import { t } from "@/i18n";
import { api } from "@/lib/api";
import { logger } from "@/lib/log";
import { Button } from "@/components/ui/Button";
import type { FileNode } from "@/types";

import ViewerError from "./ViewerError";

// The worker ships in the image; its version must equal react-pdf's pdfjs-dist.
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
const log = logger("pdf");
log.debug(
  "pdfjs runtime version=%s workerSrc=%s",
  pdfjs.version,
  pdfjs.GlobalWorkerOptions.workerSrc,
);

const HORIZONTAL_CHROME = 24 + 16;
const MIN_PAGE_WIDTH = 320;
const estPageHeight = (width: number) => Math.round(width * 1.3);
const RENDER_AHEAD = 3;
const RENDER_BEHIND = 1;

export default function PdfViewer({ file }: { file: FileNode }) {
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [error, setError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const visibleRef = useRef<Set<number>>(new Set());
  const [heights, setHeights] = useState<Map<number, number>>(new Map());
  const [pageWidth, setPageWidth] = useState(MIN_PAGE_WIDTH);
  const widthRef = useRef(MIN_PAGE_WIDTH);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(
        MIN_PAGE_WIDTH,
        Math.round(entry.contentRect.width - HORIZONTAL_CHROME),
      );
      if (w === widthRef.current) return;
      widthRef.current = w;
      setPageWidth(w);
      setHeights(new Map());
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const t0 = performance.now();
    log.debug("fetch start path=%s", file.path);
    api
      .fetchFileContent(file.path)
      .then((r) => {
        log.debug(
          "fetch headers path=%s status=%s content-type=%s content-length=%s",
          file.path,
          r.status,
          r.headers.get("content-type"),
          r.headers.get("content-length"),
        );
        return r.arrayBuffer();
      })
      .then((buf) => {
        const head = new Uint8Array(buf, 0, Math.min(8, buf.byteLength));
        const sig = String.fromCharCode(...head);
        log.debug(
          "fetch ok path=%s bytes=%d ms=%d sig=%j",
          file.path,
          buf.byteLength,
          Math.round(performance.now() - t0),
          sig,
        );
        if (!sig.startsWith("%PDF-")) {
          log.warn(
            "file does not start with %%PDF- signature; pdfjs will reject",
          );
        }
        if (!cancelled) setBuffer(buf);
      })
      .catch((e) => {
        log.error("fetch failed path=%s err=%o", file.path, e);
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [file.path]);

  const docFile = useMemo(
    () => (buffer ? { data: new Uint8Array(buffer.slice(0)) } : null),
    [buffer],
  );

  const registerSlot = useCallback((n: number, el: HTMLDivElement | null) => {
    if (el) slotRefs.current.set(n, el);
    else slotRefs.current.delete(n);
  }, []);

  useEffect(() => {
    if (!numPages) return;
    const root = containerRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const n = Number((e.target as HTMLElement).dataset.page);
          if (!n) continue;
          if (e.isIntersecting) visibleRef.current.add(n);
          else visibleRef.current.delete(n);
        }
        if (visibleRef.current.size > 0) {
          setCurrentPage(Math.min(...visibleRef.current));
        }
      },
      { root, rootMargin: "0px", threshold: 0.01 },
    );
    for (const el of slotRefs.current.values()) io.observe(el);
    return () => io.disconnect();
  }, [numPages]);

  const measurePage = useCallback((n: number) => {
    const el = slotRefs.current.get(n);
    if (!el) return;
    const h = el.getBoundingClientRect().height;
    setHeights((prev) => {
      if (prev.get(n) === h) return prev;
      const next = new Map(prev);
      next.set(n, h);
      return next;
    });
  }, []);

  const scrollToPage = useCallback((n: number) => {
    slotRefs.current.get(n)?.scrollIntoView({ block: "start" });
  }, []);

  const shouldRender = (n: number) =>
    n >= currentPage - RENDER_BEHIND && n <= currentPage + RENDER_AHEAD;

  const pageNumbers = useMemo(
    () => Array.from({ length: numPages }, (_, i) => i + 1),
    [numPages],
  );

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--color-background)]">
      <div className="flex items-center gap-2 border-b border-[var(--color-border)] px-3 py-1.5 text-xs">
        <Button
          size="sm"
          variant="ghost"
          disabled={currentPage <= 1}
          onClick={() => scrollToPage(Math.max(1, currentPage - 1))}
        >
          {t("viewersPdfPrev")}
        </Button>
        <span className="text-[var(--color-text-dim)]">
          {currentPage} / {numPages || "?"}
        </span>
        <Button
          size="sm"
          variant="ghost"
          disabled={!numPages || currentPage >= numPages}
          onClick={() => scrollToPage(Math.min(numPages || 1, currentPage + 1))}
        >
          {t("viewersPdfNext")}
        </Button>
      </div>
      <div ref={containerRef} className="flex-1 overflow-auto p-3">
        {error ? (
          <ViewerError message={error} path={file.path} />
        ) : !docFile ? (
          <div className="text-xs text-[var(--color-text-dim)]">
            {t("viewersPdfLoading")}
          </div>
        ) : (
          <PdfDoc
            file={docFile}
            onLoadSuccess={(doc) => {
              log.debug(
                "document load success path=%s numPages=%d fingerprint=%s",
                file.path,
                doc.numPages,
                doc.fingerprints?.[0] ?? "-",
              );
              setNumPages(doc.numPages);
            }}
            onLoadError={(err) => {
              log.error(
                "document load error path=%s name=%s message=%s",
                file.path,
                err?.name,
                err?.message,
              );
            }}
            onSourceError={(err) => {
              log.error("document source error path=%s err=%o", file.path, err);
            }}
            loading={
              <div className="text-xs text-[var(--color-text-dim)]">
                {t("viewersPdfLoading")}
              </div>
            }
            error={
              <div className="text-xs text-red-400">
                {t("viewersPdfFailed")}
              </div>
            }
          >
            {}
            <div className="mx-auto flex w-fit flex-col items-center gap-3">
              {pageNumbers.map((n) => (
                <div
                  key={n}
                  data-page={n}
                  ref={(el) => registerSlot(n, el)}
                  className="shadow-sm ring-1 ring-[var(--color-border)]"
                  style={
                    shouldRender(n)
                      ? undefined
                      : {
                          width: pageWidth,
                          height: heights.get(n) ?? estPageHeight(pageWidth),
                        }
                  }
                >
                  {shouldRender(n) ? (
                    <Page
                      pageNumber={n}
                      width={pageWidth}
                      onRenderSuccess={() => {
                        measurePage(n);
                        log.debug("page render success page=%d", n);
                      }}
                      onLoadError={(err) =>
                        log.error(
                          "page load error page=%d name=%s message=%s",
                          n,
                          err?.name,
                          err?.message,
                        )
                      }
                      onRenderError={(err) =>
                        log.error(
                          "page render error page=%d name=%s message=%s",
                          n,
                          err?.name,
                          err?.message,
                        )
                      }
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-[var(--color-text-dim)]">
                      {t("viewersPdfPage", { n })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </PdfDoc>
        )}
      </div>
    </div>
  );
}
