import { Check, Copy } from "lucide-react";
import type { ReactNode } from "react";

import { t } from "@/i18n";
import { useCopyToClipboard } from "@/lib/useCopyToClipboard";

export default function MarkdownCodeBlock({
  language,
  code,
  children,
}: {
  language: string | null;
  code: string;
  children: ReactNode;
}) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();

  return (
    <div className="my-3 overflow-hidden rounded-lg border border-[var(--color-border)]">
      <div className="flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-1 text-caption text-[var(--color-text-dim)]">
        <span className="lowercase">
          {language ?? t("viewersCodeBlockPlainText")}
        </span>
        <button
          type="button"
          onClick={() => void copyToClipboard(code)}
          aria-label={
            language
              ? t("viewersCodeBlockCopyLanguage", { language })
              : t("viewersCodeBlockCopyCode")
          }
          className="flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]"
        >
          {isCopied ? (
            <Check className="h-3 w-3" />
          ) : (
            <Copy className="h-3 w-3" />
          )}
          {isCopied ? t("viewersCopied") : t("copy")}
        </button>
      </div>
      <pre className="overflow-x-auto bg-[var(--color-surface)] p-3 text-sm leading-relaxed">
        {children}
      </pre>
    </div>
  );
}
