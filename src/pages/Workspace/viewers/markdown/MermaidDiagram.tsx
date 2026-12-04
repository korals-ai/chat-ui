import { useEffect, useRef, useState } from "react";

import { t } from "@/i18n";
import { useTheme } from "@/lib/theme";

let diagramSeq = 0;

type RenderState = { svg: string | null; error: string | null };

export default function MermaidDiagram({ code }: { code: string }) {
  const theme = useTheme((s) => s.theme);
  const [{ svg, error }, setState] = useState<RenderState>({
    svg: null,
    error: null,
  });
  const idRef = useRef(`mermaid-${++diagramSeq}`);

  useEffect(() => {
    let cancelled = false;

    import("mermaid")
      .then(async (mod) => {
        const mermaid = mod.default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: theme === "dark" ? "dark" : "default",
          fontFamily: "inherit",
        });
        await mermaid.parse(code);
        const { svg: out } = await mermaid.render(idRef.current, code);
        if (!cancelled) setState({ svg: out, error: null });
      })
      .catch((e: unknown) => {
        if (!cancelled)
          setState({
            svg: null,
            error: e instanceof Error ? e.message : t("viewersDiagramFailed"),
          });
      });

    return () => {
      cancelled = true;
    };
  }, [code, theme]);

  if (error) {
    return (
      <div className="my-3 overflow-hidden rounded-lg border border-amber-500/40">
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-caption text-amber-500">
          {t("viewersDiagramError", { error })}
        </div>
        <pre className="overflow-x-auto p-3 font-mono text-xs">{code}</pre>
      </div>
    );
  }

  if (!svg)
    return (
      <div className="my-3 rounded-lg border border-[var(--color-border)] p-4 text-xs text-[var(--color-text-dim)]">
        {t("viewersDiagramRendering")}
      </div>
    );

  return (
    <div
      role="img"
      aria-label={t("viewersDiagramLabel")}
      className="my-3 flex justify-center overflow-x-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3 [&_svg]:h-auto [&_svg]:max-w-full"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
