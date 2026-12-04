import { useEffect, useRef, useState } from "react";
import { DxfViewer as DxfViewerLib } from "dxf-viewer";

import { useAuthActions } from "@/auth/authActions";
import { t } from "@/i18n";
import { api, readMtimeHeader } from "@/lib/api";
import { newPollGuard, pollFileContent } from "@/lib/backgroundPoll";
import { shouldPollNow } from "@/lib/idlePresence";
import type { FileNode } from "@/types";

import DxfRenderWorker from "./dxfViewerWorker?worker";
import { DXF_MAX_PREVIEW_BYTES } from "./previewLimits";
import { TooLargeToPreview } from "./TooLargeToPreview";

const WHITE = Object.defineProperty({}, "getHex", {
  value: () => 0xffffff,
  enumerable: false,
}) as unknown as never;

const EXTERNAL_POLL_MS = 2000;

const newRenderWorker = () => new DxfRenderWorker();

export default function DxfViewer({ file }: { file: FileNode }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<InstanceType<typeof DxfViewerLib> | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const mtimeRef = useRef<number | null>(null);
  const loadingRef = useRef(false);
  const pollGuardRef = useRef(newPollGuard());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tooLargeBytes, setTooLargeBytes] = useState<number | null>(null);
  const { signIn } = useAuthActions();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setTooLargeBytes(null);
    mtimeRef.current = null;

    const viewer = new DxfViewerLib(container, {
      autoResize: true,
      clearColor: WHITE,
      clearAlpha: 1,
    });
    viewerRef.current = viewer;

    const loadFromServer = async () => {
      if (cancelled) return;
      loadingRef.current = true;
      try {
        const res = await api.fetchFileContent(file.path);
        const mt = readMtimeHeader(res.headers);
        const blob = await res.blob();
        if (cancelled) return;
        if (blob.size > DXF_MAX_PREVIEW_BYTES) {
          mtimeRef.current = Number.isFinite(mt) ? mt : null;
          setTooLargeBytes(blob.size);
          setLoading(false);
          return;
        }
        setTooLargeBytes(null);
        const newUrl = URL.createObjectURL(blob);
        const oldUrl = blobUrlRef.current;
        blobUrlRef.current = newUrl;
        await viewer.Load({ url: newUrl, workerFactory: newRenderWorker });
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        if (cancelled) return;
        mtimeRef.current = Number.isFinite(mt) ? mt : null;
        setLoading(false);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        loadingRef.current = false;
      }
    };

    void loadFromServer();

    const poll = async () => {
      if (cancelled) return;
      if (loadingRef.current) return;
      if (!shouldPollNow()) return;
      if (mtimeRef.current === null) return;
      try {
        const res = await pollFileContent(file.path, pollGuardRef.current);
        if (!res) return;
        const mt = readMtimeHeader(res.headers);
        if (!Number.isFinite(mt)) return;
        if (mt - mtimeRef.current <= 1e-3) return;
        loadingRef.current = true;
        const blob = await res.blob();
        if (cancelled) return;
        if (blob.size > DXF_MAX_PREVIEW_BYTES) {
          mtimeRef.current = mt;
          setTooLargeBytes(blob.size);
          return;
        }
        setTooLargeBytes(null);
        const newUrl = URL.createObjectURL(blob);
        const oldUrl = blobUrlRef.current;
        blobUrlRef.current = newUrl;
        await viewer.Load({ url: newUrl, workerFactory: newRenderWorker });
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        mtimeRef.current = mt;
      } catch {
        // Transient errors — next tick retries. A real outage shows up
        // in the auth/save layer.
      } finally {
        loadingRef.current = false;
      }
    };
    const id = window.setInterval(poll, EXTERNAL_POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(id);
      try {
        viewer.Destroy();
      } catch {
        // viewer may already be destroyed; nothing to do
      }
      viewerRef.current = null;
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [file.path]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-white">
      <div ref={containerRef} className="h-full w-full" />
      {}
      {tooLargeBytes !== null ? (
        <div className="absolute inset-0">
          <TooLargeToPreview
            file={file}
            limitBytes={DXF_MAX_PREVIEW_BYTES}
            actualBytes={tooLargeBytes}
          />
        </div>
      ) : null}
      {loading && !error ? (
        <div className="absolute start-3 top-3 rounded bg-black/60 px-2 py-1 text-xs text-white">
          {t("viewersDxfRendering")}
        </div>
      ) : null}
      {error === "HTTP 401" ? (
        <div className="absolute start-3 top-3 flex items-center gap-2 rounded bg-black/80 px-2 py-1 text-xs text-white">
          <span>{t("viewersDxfNotSignedIn")}</span>
          <button
            className="rounded border border-white/40 px-1.5 py-0.5 hover:bg-white/10"
            onClick={() => signIn()}
          >
            {t("viewersSignIn")}
          </button>
        </div>
      ) : error ? (
        <div className="absolute start-3 top-3 rounded bg-red-600/80 px-2 py-1 text-xs text-white">
          {t("viewersDxfError", { error })}
        </div>
      ) : null}
    </div>
  );
}
