import { useEffect, useState } from "react";

import { t } from "@/i18n";
import { api } from "@/lib/api";
import type { FileNode } from "@/types";

import ViewerError from "./ViewerError";

export default function HtmlViewer({ file }: { file: FileNode }) {
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .fetchFileContent(file.path)
      .then((r) => r.text())
      .then((text) => {
        if (!cancelled) setHtml(text);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [file.path]);

  if (error) return <ViewerError message={error} path={file.path} />;
  if (html === null)
    return (
      <div className="p-4 text-xs text-[var(--color-text-dim)]">
        {t("loading")}
      </div>
    );

  // allow-scripts WITHOUT allow-same-origin: generated reports (charts, tables)
  // need JS, and the frame stays an opaque origin, so it cannot reach this
  // app's storage, cookies, bearer token or DOM. Never add allow-same-origin
  // with allow-scripts: together they let the page remove its own sandbox.
  return (
    <iframe
      title={file.name}
      srcDoc={html}
      sandbox="allow-scripts"
      className="h-full w-full border-0 bg-white"
    />
  );
}
