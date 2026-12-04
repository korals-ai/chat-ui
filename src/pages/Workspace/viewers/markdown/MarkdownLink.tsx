import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";

import { t } from "@/i18n";
import { openFileInViewer } from "@/lib/openFileBus";

import { resolveMarkdownHref } from "./resolveMarkdownHref";

export default function MarkdownLink({
  href,
  fromPath,
  children,
}: {
  href: string;
  fromPath: string;
  children: ReactNode;
}) {
  const target = resolveMarkdownHref(href, fromPath);
  const linkClass =
    "text-[var(--color-accent)] underline underline-offset-2 hover:opacity-80";

  switch (target.kind) {
    case "unsafe":
      return <span>{children}</span>;

    case "anchor":
      return (
        <a href={`#${target.hash}`} className={linkClass}>
          {children}
        </a>
      );

    case "external":
      return (
        <a
          href={target.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${linkClass} inline-flex items-center gap-0.5`}
        >
          {children}
          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
        </a>
      );

    case "workspace":
      return (
        <button
          type="button"
          title={target.path}
          aria-label={t("openNameInViewer", { name: target.path })}
          onClick={() => openFileInViewer(target.path)}
          className={`${linkClass} inline text-start`}
        >
          {children}
        </button>
      );
  }
}
