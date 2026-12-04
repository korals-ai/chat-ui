import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Check, Copy, Eye, FileCode2 } from "lucide-react";

import { AgentProfileCard } from "@/components/agent/AgentProfileCard";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { t } from "@/i18n";
import { agentNameOf } from "@/lib/agentIdentity";
import { api, readMtimeHeader } from "@/lib/api";
import { newPollGuard, pollFileContent } from "@/lib/backgroundPoll";
import { isEditable } from "@/lib/fileAccess";
import { shouldPollNow } from "@/lib/idlePresence";
import { useAgentIdentity } from "@/lib/useAgentIdentity";
import { useCopyToClipboard } from "@/lib/useCopyToClipboard";
import { cn } from "@/lib/utils";
import type { FileNode } from "@/types";

import MonacoViewer from "./MonacoViewer";
import ViewerError from "./ViewerError";
import {
  effectiveMarkdownViewMode,
  isTooBigToRender,
  loadMarkdownViewMode,
  type MarkdownViewMode,
  saveMarkdownViewMode,
} from "./markdown/markdownViewMode";
import { formatBytes, MARKDOWN_RENDER_MAX_BYTES } from "./previewLimits";

const MarkdownPreview = lazy(() => import("./markdown/MarkdownPreview"));

const PREVIEW_POLL_MS = 2000;

export default function MarkdownViewer({ file }: { file: FileNode }) {
  const [picked, setPicked] = useState<MarkdownViewMode>(loadMarkdownViewMode);
  const mode = effectiveMarkdownViewMode(picked, file.size);
  const tooBig = isTooBigToRender(file.size);

  const chooseMode = useCallback((next: MarkdownViewMode) => {
    setPicked(next);
    saveMarkdownViewMode(next);
  }, []);

  const agentName = agentNameOf(file.path);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {agentName !== null && (
        <AgentProfileHeader name={agentName} file={file} />
      )}
      <MarkdownToolbar
        file={file}
        mode={mode}
        previewDisabled={tooBig}
        onModeChange={chooseMode}
      />
      {mode === "preview" ? (
        <div
          role="tabpanel"
          aria-label={t("viewersMarkdownRendered")}
          className="min-h-0 flex-1"
        >
          <PreviewPane file={file} />
        </div>
      ) : (
        <div
          role="tabpanel"
          aria-label={t("viewersMarkdownSource")}
          className="min-h-0 flex-1"
        >
          {tooBig && (
            <div className="border-b border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-1.5 text-caption text-[var(--color-text-dim)]">
              {t("viewersMarkdownTooBig", {
                size: formatBytes(file.size),
                limit: formatBytes(MARKDOWN_RENDER_MAX_BYTES),
              })}
            </div>
          )}
          {}
          <MonacoViewer file={file} />
        </div>
      )}
    </div>
  );
}

// An agent role file opens under its profile (avatar, description,
// greeting, starters, model and tools); the markdown below stays the file.
function AgentProfileHeader({ name, file }: { name: string; file: FileNode }) {
  const agent = useAgentIdentity(name, file);
  return (
    <div className="max-h-[45%] shrink-0 overflow-auto border-b border-[var(--color-border)] bg-[var(--color-surface)] p-3">
      <AgentProfileCard
        agent={agent}
        readOnly={file.read_only === true || !isEditable(file)}
      />
    </div>
  );
}

function MarkdownToolbar({
  file,
  mode,
  previewDisabled,
  onModeChange,
}: {
  file: FileNode;
  mode: MarkdownViewMode;
  previewDisabled: boolean;
  onModeChange: (mode: MarkdownViewMode) => void;
}) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();

  const copySource = useCallback(
    () =>
      void copyToClipboard(async () => {
        const res = await api.fetchFileContent(file.path);
        return res.text();
      }),
    [copyToClipboard, file.path],
  );

  return (
    <div className="flex h-8 shrink-0 items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-background)] px-2">
      <div
        role="tablist"
        aria-label={t("viewersMarkdownViewMode")}
        className="flex items-center gap-0.5 rounded-md border border-[var(--color-border)] p-0.5"
      >
        <ModeTab
          label={t("viewersMarkdownPreviewTab")}
          icon={<Eye className="h-3 w-3" />}
          active={mode === "preview"}
          disabled={previewDisabled}
          onClick={() => onModeChange("preview")}
        />
        <ModeTab
          label={t("viewersMarkdownSourceTab")}
          icon={<FileCode2 className="h-3 w-3" />}
          active={mode === "source"}
          onClick={() => onModeChange("source")}
        />
      </div>
      <button
        type="button"
        onClick={copySource}
        aria-label={t("viewersMarkdownCopySource")}
        className="flex items-center gap-1 rounded px-2 py-1 text-caption text-[var(--color-text-dim)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
      >
        {isCopied ? (
          <Check className="h-3 w-3" />
        ) : (
          <Copy className="h-3 w-3" />
        )}
        {isCopied ? t("viewersCopied") : t("viewersMarkdownCopy")}
      </button>
    </div>
  );
}

function ModeTab({
  label,
  icon,
  active,
  disabled = false,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex items-center gap-1 rounded px-2 py-0.5 text-caption transition-colors",
        active
          ? "bg-[var(--color-surface-2)] text-[var(--color-text)]"
          : "text-[var(--color-text-dim)] hover:text-[var(--color-text)]",
        disabled &&
          "cursor-not-allowed opacity-40 hover:text-[var(--color-text-dim)]",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function PreviewPane({ file }: { file: FileNode }) {
  const [source, setSource] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mtime, setMtime] = useState<number | null>(null);
  const pollGuardRef = useRef(newPollGuard());

  useEffect(() => {
    let cancelled = false;
    /* eslint-disable react-hooks/set-state-in-effect -- per-path (re)load */
    setError(null);
    setSource(null);
    setMtime(null);
    /* eslint-enable react-hooks/set-state-in-effect */
    api
      .fetchFileContent(file.path)
      .then(async (res) => {
        const mt = readMtimeHeader(res.headers);
        const text = await res.text();
        if (cancelled) return;
        setMtime(Number.isFinite(mt) ? mt : null);
        setSource(text);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [file.path]);

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      if (cancelled || !shouldPollNow()) return;
      if (mtime === null) return;
      try {
        const res = await pollFileContent(file.path, pollGuardRef.current);
        if (!res) return;
        const serverMtime = readMtimeHeader(res.headers);
        if (!Number.isFinite(serverMtime)) return;
        if (serverMtime - mtime <= 1e-3) return;
        const text = await res.text();
        if (cancelled) return;
        setMtime(serverMtime);
        setSource(text);
      } catch {
        // Transient — the next tick retries. A real outage surfaces on the
        // auth layer and in the editor's own save path.
      }
    };
    const id = window.setInterval(tick, PREVIEW_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [file.path, mtime]);

  if (error) return <ViewerError message={error} path={file.path} />;
  if (source === null)
    return (
      <div className="p-4 text-xs text-[var(--color-text-dim)]">
        {t("loading")}
      </div>
    );

  return (
    <ErrorBoundary
      fallback={({ error: crash }) => (
        <ViewerError message={crash.message} path={file.path} />
      )}
    >
      <Suspense
        fallback={
          <div className="p-4 text-xs text-[var(--color-text-dim)]">
            {t("viewersMarkdownRendering")}
          </div>
        }
      >
        <MarkdownPreview source={source} filePath={file.path} />
      </Suspense>
    </ErrorBoundary>
  );
}
