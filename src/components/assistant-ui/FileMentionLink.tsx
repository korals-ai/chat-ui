import type { ComponentPropsWithoutRef } from "react";
import { Link } from "react-router-dom";

import { basenameOf, dirnameOf } from "@/lib/chatInsert";
import { useFileMentionIndex } from "@/lib/fileMentionContext";
import { linkedWorkspaceFile } from "@/lib/fileMentions";
import { isCrossOriginHref } from "@/lib/isCrossOriginHref";
import { cn } from "@/lib/utils";
import { workspaceLinkTarget } from "@/lib/workspaceLink";
import { openFileInViewer } from "@/lib/openFileBus";
import { FileTypeIcon } from "@/pages/Workspace/fileIcons";
import { t } from "@/i18n";

const NEW_TAB_PROPS = { target: "_blank", rel: "noopener noreferrer" } as const;

export function FileMentionLink({ path }: { path: string }) {
  const name = basenameOf(path);
  const dir = dirnameOf(path);
  return (
    <button
      type="button"
      title={path}
      onClick={() => openFileInViewer(path)}
      aria-label={t("openNameInViewer", { name })}
      className="mx-0.5 inline-flex items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] px-1 py-px align-baseline font-mono text-[0.85em] text-[var(--color-accent)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-surface)]"
    >
      <FileTypeIcon
        name={name}
        className="h-3 w-3 shrink-0 text-[var(--color-accent)]"
      />
      <span dir="ltr" className="truncate">
        {dir && <span className="opacity-60">{dir}/</span>}
        {name}
      </span>
    </button>
  );
}

export function WorkspaceFileAnchor({
  href,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"a">) {
  const path = linkedWorkspaceFile(href, useFileMentionIndex());
  if (path) {
    return (
      <button
        type="button"
        title={path}
        dir="auto"
        onClick={() => openFileInViewer(path)}
        className={cn(
          "inline text-start text-primary underline underline-offset-2 hover:text-primary/80",
          className,
        )}
      >
        {children}
      </button>
    );
  }
  // react-markdown's urlTransform empties a javascript:, vbscript: or data:
  // href; an <a href=""> would reload the page, so the text stays text.
  if (!href) return <>{children}</>;
  const linkClass = cn(
    "text-primary underline underline-offset-2 hover:text-primary/80",
    className,
  );
  const inApp = workspaceLinkTarget(href);
  if (inApp) {
    return (
      <Link to={inApp} dir="auto" className={linkClass} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <a
      href={href}
      dir="auto"
      {...(isCrossOriginHref(href) ? NEW_TAB_PROPS : {})}
      className={linkClass}
      {...props}
    >
      {children}
    </a>
  );
}
