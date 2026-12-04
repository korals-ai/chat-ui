import { useEffect, useRef, useState } from "react";

import { t } from "@/i18n";
import { api, type EditorSession } from "@/lib/api";
import { isEditable } from "@/lib/fileAccess";
import { EMBEDDED_FRAME_INPUT_EVENT } from "@/lib/idlePresence";
import type { FileNode } from "@/types";

import {
  editorUrl,
  officeKind,
  parseEditorMessage,
  uiDefaults,
} from "./officeEditorContract";
import ViewerError from "./ViewerError";
import ViewOnlyNotice from "./ViewOnlyNotice";

type SaveState = "clean" | "modified" | "saved";

function sessionError(e: unknown): Error {
  const message = e instanceof Error ? e.message : String(e);
  const status = /^(\d{3})\b/.exec(message)?.[1];
  if (status === "503") return new Error(t("viewersOfficeUnavailable"));
  return status ? new Error(`HTTP ${status}`) : new Error(message);
}

export default function OfficeEditor({ file }: { file: FileNode }) {
  const editable = isEditable(file);
  const paneRef = useRef<HTMLDivElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [session, setSession] = useState<EditorSession | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("clean");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [defaults, setDefaults] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .createEditorSession(file.path)
      .then((s) => {
        if (cancelled) return;
        const width = paneRef.current?.clientWidth ?? window.innerWidth;
        setDefaults(uiDefaults(officeKind(file.name), width));
        setSession(s);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(sessionError(e));
      });
    return () => {
      cancelled = true;
    };
  }, [file.path, file.name]);

  useEffect(() => {
    if (session && formRef.current) formRef.current.submit();
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const origin = new URL(session.action_url).origin;
    const onMessage = (ev: MessageEvent) => {
      if (ev.origin !== origin) return;
      const m = parseEditorMessage(ev.data);
      if (!m) return;
      if (m.MessageId === "App_LoadingStatus") {
        if (m.Values?.Status === "Document_Loaded") {
          setLoaded(true);
          iframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({
              MessageId: "Host_PostmessageReady",
              SendTime: Date.now(),
            }),
            origin,
          );
        } else if (m.Values?.Status === "Failed") {
          setError(new Error(t("viewersOfficeCouldNotOpen")));
        }
      } else if (m.MessageId === "Doc_ModifiedStatus") {
        if (m.Values?.Modified)
          window.dispatchEvent(new Event(EMBEDDED_FRAME_INPUT_EVENT));
        setSaveState((prev) => {
          if (m.Values?.Modified) return "modified";
          if (prev === "modified") {
            setSavedAt(Date.now());
            return "saved";
          }
          return prev;
        });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [session]);

  if (error)
    return (
      <ViewerError message={error.message} path={file.path} action="open" />
    );

  return (
    <div
      ref={paneRef}
      data-testid="office-editor"
      className="relative flex h-full flex-col overflow-hidden bg-[var(--color-background)]"
    >
      {!editable && <ViewOnlyNotice path={file.path} />}
      <SaveChip state={saveState} savedAt={savedAt} />
      {!loaded && (
        <div className="absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 text-center text-xs text-[var(--color-text-dim)]">
          {session ? t("viewersOfficeOpening") : t("viewersOfficePreparing")}
        </div>
      )}
      {session && defaults && (
        <>
          <iframe
            ref={iframeRef}
            name={`office-${session.file_id}`}
            title={file.name}
            data-testid="office-editor-frame"
            className="min-h-0 flex-1 border-0"
            allow="clipboard-read; clipboard-write"
          />
          <form
            ref={formRef}
            method="POST"
            action={editorUrl(session, defaults)}
            target={`office-${session.file_id}`}
            hidden
            data-testid="office-editor-form"
          >
            <input
              type="hidden"
              name="access_token"
              value={session.access_token}
            />
            <input
              type="hidden"
              name="access_token_ttl"
              value={String(session.access_token_ttl)}
            />
          </form>
        </>
      )}
    </div>
  );
}

function SaveChip({
  state,
  savedAt,
}: {
  state: SaveState;
  savedAt: number | null;
}) {
  if (state === "clean") return null;
  const text =
    state === "modified"
      ? t("viewersOfficeUnsavedChanges")
      : savedAt
        ? t("viewersOfficeSavedAt", {
            time: new Date(savedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          })
        : t("viewersSaved");
  return (
    <div
      role="status"
      data-testid="office-save-chip"
      className={`absolute end-2 top-2 z-10 rounded px-2 py-0.5 text-xs ${
        state === "modified"
          ? "bg-amber-500/15 text-amber-600"
          : "bg-emerald-500/15 text-emerald-600"
      }`}
    >
      {text}
    </div>
  );
}
