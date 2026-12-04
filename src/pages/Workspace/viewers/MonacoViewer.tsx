import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { OnMount } from "@monaco-editor/react";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { t } from "@/i18n";
import { api, readMtimeHeader } from "@/lib/api";
import { newPollGuard, pollFileContent } from "@/lib/backgroundPoll";
import { shouldPollNow } from "@/lib/idlePresence";
import { computeLineDiff, shouldRefetchOnPoll } from "@/lib/diffLines";
import { clearDraft, loadDraft, saveDraft } from "@/lib/fileDrafts";
import { isEditable } from "@/lib/fileAccess";
import { runtimeConfig } from "@/lib/runtimeConfig";
import { invalidateFoldersOf } from "@/lib/workspaceFolders";
import { useTheme } from "@/lib/theme";
import type { FileNode } from "@/types";

import { editorFontFamily } from "./monacoFont";
import ViewerError from "./ViewerError";
import ViewOnlyNotice from "./ViewOnlyNotice";

const Editor = lazy(() =>
  import("@/lib/monacoSetup").then(() => import("@monaco-editor/react")),
);

const LANGUAGE_BY_EXT: Record<string, string> = {
  ts: "typescript",
  tsx: "typescript",
  js: "javascript",
  jsx: "javascript",
  py: "python",
  md: "markdown",
  json: "json",
  yaml: "yaml",
  yml: "yaml",
  html: "html",
  css: "css",
  sh: "shell",
  sql: "sql",
  xml: "xml",
  csv: "plaintext",
  txt: "plaintext",
};

export type SaveStatus =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; at: number }
  | { kind: "error"; message: string }
  | { kind: "stale" };

const AUTOSAVE_DEBOUNCE_MS = 750;
const EXTERNAL_POLL_MS = 2000;
const FLASH_DECORATION_MS = 1500;

export default function MonacoViewer({ file }: { file: FileNode }) {
  const editable = isEditable(file);
  const queryClient = useQueryClient();
  const theme = useTheme((s) => s.theme);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [initialContent, setInitialContent] = useState<string>("");
  const [status, setStatus] = useState<SaveStatus>({ kind: "idle" });
  const [dirty, setDirty] = useState(false);

  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const monacoRef = useRef<Parameters<OnMount>[1] | null>(null);
  const mtimeRef = useRef<number | null>(null);
  const loadedContentRef = useRef<string>("");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyRef = useRef(false);
  const pollGuardRef = useRef(newPollGuard());

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setLoadError(null);
    setDirty(false);
    dirtyRef.current = false;
    setStatus({ kind: "idle" });
    mtimeRef.current = null;

    api
      .fetchFileContent(file.path)
      .then(async (r) => {
        const mt = readMtimeHeader(r.headers);
        const text = await r.text();
        if (cancelled) return;
        mtimeRef.current = Number.isFinite(mt) ? mt : null;
        loadedContentRef.current = text;
        setInitialContent(text);
        const ed = editorRef.current;
        if (ed && ed.getValue() !== text) ed.setValue(text);
        setLoading(false);
      })
      .catch((e) => {
        if (!cancelled) {
          setLoadError(e instanceof Error ? e.message : String(e));
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [file.path]);

  const save = useCallback(
    async (opts: { force?: boolean } = {}): Promise<void> => {
      if (!dirtyRef.current) return;
      const ed = editorRef.current;
      if (!ed) return;
      const text = ed.getValue();
      setStatus({ kind: "saving" });
      try {
        const { mtime } = await api.saveFileContent(
          file.path,
          text,
          opts.force ? undefined : (mtimeRef.current ?? undefined),
        );
        mtimeRef.current = mtime;
        loadedContentRef.current = text;
        dirtyRef.current = false;
        setDirty(false);
        setStatus({ kind: "saved", at: Date.now() });
        clearDraft(file.path);
        void invalidateFoldersOf(queryClient, [file.path]);
      } catch (e) {
        if (e && typeof e === "object" && "code" in e && e.code === "STALE") {
          setStatus({ kind: "stale" });
        } else {
          setStatus({
            kind: "error",
            message: e instanceof Error ? e.message : String(e),
          });
        }
      }
    },
    [file.path, queryClient],
  );

  const scheduleAutosave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      void save();
    }, AUTOSAVE_DEBOUNCE_MS);
  }, [save]);

  useEffect(() => {
    if (loading || loadError || !editable) return;
    const draft = loadDraft(file.path);
    if (!draft) return;
    if (draft.text === loadedContentRef.current) {
      clearDraft(file.path);
      return;
    }
    setInitialContent(draft.text);
    const ed = editorRef.current;
    if (ed && ed.getValue() !== draft.text) ed.setValue(draft.text);
    dirtyRef.current = true;
    setDirty(true);
    scheduleAutosave();
  }, [file.path, loading, loadError, editable, scheduleAutosave]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
      if (dirtyRef.current && editorRef.current) {
        const text = editorRef.current.getValue();
        const mt = mtimeRef.current;
        void api
          .saveFileContent(file.path, text, mt ?? undefined)
          .then(() => clearDraft(file.path))
          .catch(() => saveDraft(file.path, text));
      }
    };
  }, [file.path]);

  useEffect(() => {
    const onBlur = () => void save();
    const onVis = () => {
      if (document.visibilityState === "hidden") void save();
    };
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [save]);

  const handleMount: OnMount = useCallback((editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
  }, []);

  const applyExternalUpdate = useCallback(
    (text: string, nextMtime: number | null) => {
      const ed = editorRef.current;
      const monaco = monacoRef.current;
      if (!ed || !monaco) return;
      const prev = loadedContentRef.current;
      const diff = computeLineDiff(prev, text);
      ed.setValue(text);
      loadedContentRef.current = text;
      mtimeRef.current = nextMtime;
      dirtyRef.current = false;
      setDirty(false);

      if (diff.added.length === 0 && diff.deletionPointsInNew.length === 0) {
        return;
      }
      const addedDecos = diff.added.map((r) => ({
        range: new monaco.Range(r.startLine, 1, r.endLine, 1),
        options: {
          isWholeLine: true,
          className: "ui-flash-added",
          overviewRuler: {
            color: "rgba(63,185,80,0.6)",
            position: monaco.editor.OverviewRulerLane.Left,
          },
        },
      }));
      const removedDecos = diff.deletionPointsInNew.map((line) => ({
        range: new monaco.Range(line, 1, line, 1),
        options: {
          isWholeLine: true,
          className: "ui-flash-removed",
          overviewRuler: {
            color: "rgba(248,81,73,0.6)",
            position: monaco.editor.OverviewRulerLane.Left,
          },
        },
      }));
      const collection = ed.createDecorationsCollection([
        ...addedDecos,
        ...removedDecos,
      ]);
      window.setTimeout(() => collection.clear(), FLASH_DECORATION_MS);
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      if (cancelled) return;
      const hidden = document.visibilityState === "hidden";
      if (hidden || !shouldPollNow()) return;
      if (dirtyRef.current) return;
      if (mtimeRef.current === null) return;
      try {
        const res = await pollFileContent(file.path, pollGuardRef.current);
        if (!res) return;
        const serverMtime = readMtimeHeader(res.headers);
        const decision = shouldRefetchOnPoll({
          lastKnownMtime: mtimeRef.current,
          serverMtime: Number.isFinite(serverMtime) ? serverMtime : null,
          dirty: dirtyRef.current,
          tabHidden: hidden,
        });
        if (!decision) return;
        const text = await res.text();
        if (cancelled) return;
        applyExternalUpdate(
          text,
          Number.isFinite(serverMtime) ? serverMtime : null,
        );
      } catch {
        // Swallow transient errors — the next tick will retry. A real
        // outage surfaces elsewhere (auth layer, save path).
      }
    };
    const id = window.setInterval(tick, EXTERNAL_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [file.path, applyExternalUpdate]);

  const handleChange = useCallback(
    (value: string | undefined) => {
      const next = value ?? "";
      const isDirty = next !== loadedContentRef.current;
      dirtyRef.current = isDirty;
      setDirty(isDirty);
      if (isDirty) scheduleAutosave();
    },
    [scheduleAutosave],
  );

  const reloadFromDisk = useCallback(async () => {
    try {
      const res = await api.fetchFileContent(file.path);
      const mt = readMtimeHeader(res.headers);
      const text = await res.text();
      mtimeRef.current = Number.isFinite(mt) ? mt : null;
      loadedContentRef.current = text;
      if (editorRef.current) editorRef.current.setValue(text);
      dirtyRef.current = false;
      setDirty(false);
      setStatus({ kind: "idle" });
    } catch (e) {
      setStatus({
        kind: "error",
        message: e instanceof Error ? e.message : String(e),
      });
    }
  }, [file.path]);

  const forceOverwrite = useCallback(() => void save({ force: true }), [save]);

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const language = LANGUAGE_BY_EXT[ext] ?? "plaintext";

  if (loadError) return <ViewerError message={loadError} path={file.path} />;
  if (loading)
    return (
      <div className="p-4 text-xs text-[var(--color-text-dim)]">
        {t("loading")}
      </div>
    );

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      {!editable && <ViewOnlyNotice path={file.path} />}
      <div className="flex-1 overflow-hidden">
        <ErrorBoundary
          fallback={({ error: crash }) => (
            <ViewerError message={crash.message} path={file.path} />
          )}
        >
          <Suspense
            fallback={
              <div className="p-4 text-xs text-[var(--color-text-dim)]">
                {t("viewersEditorInitialising")}
              </div>
            }
          >
            {}
            <Editor
              key={file.path}
              defaultValue={initialContent}
              defaultLanguage={language}
              theme={theme === "dark" ? "vs-dark" : "vs-light"}
              onMount={handleMount}
              onChange={handleChange}
              options={{
                readOnly: !editable,
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: editorFontFamily(
                  runtimeConfig()?.theme?.font?.family,
                ),
                wordWrap: "on",
                scrollBeyondLastLine: false,
                renderLineHighlight: "none",
                overviewRulerLanes: 0,
                overviewRulerBorder: false,
                hideCursorInOverviewRuler: true,
                scrollbar: {
                  verticalScrollbarSize: 10,
                  horizontalScrollbarSize: 10,
                },
              }}
            />
          </Suspense>
        </ErrorBoundary>
      </div>
      <StatusBar
        status={status}
        dirty={dirty}
        onForceOverwrite={forceOverwrite}
        onReload={reloadFromDisk}
      />
    </div>
  );
}

export function StatusBar({
  status,
  dirty,
  onForceOverwrite,
  onReload,
}: {
  status: SaveStatus;
  dirty: boolean;
  onForceOverwrite: () => void;
  onReload: () => void;
}) {
  if (status.kind === "stale") {
    return (
      <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-caption">
        <span className="text-amber-400">
          {t("viewersEditorChangedOnDisk")}
        </span>
        <div className="flex items-center gap-2">
          <button
            className="rounded border border-[var(--color-border)] px-2 py-0.5 hover:bg-[var(--color-surface-2)]"
            onClick={onReload}
          >
            {t("viewersEditorDiscardMine")}
          </button>
          <button
            className="rounded border border-red-400/50 px-2 py-0.5 text-red-400 hover:bg-red-400/10"
            onClick={onForceOverwrite}
          >
            {t("viewersEditorOverwrite")}
          </button>
        </div>
      </div>
    );
  }

  let label = "";
  let tone = "text-[var(--color-text-dim)]";
  if (status.kind === "saving") label = t("viewersSaving");
  else if (status.kind === "error") {
    label = t("viewersEditorSaveFailed", { message: status.message });
    tone = "text-red-400";
  } else if (dirty) label = t("viewersEditorUnsaved");
  else if (status.kind === "saved") label = t("viewersSaved");
  if (!label) return null;

  return (
    <div
      role="status"
      className={`pointer-events-none absolute bottom-2 end-4 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/90 px-2.5 py-0.5 text-caption shadow-sm backdrop-blur-sm ${tone}`}
    >
      {label}
    </div>
  );
}
