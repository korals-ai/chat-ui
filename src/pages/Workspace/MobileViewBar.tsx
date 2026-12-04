import {
  AppWindow,
  FolderOpen,
  Globe,
  MessageSquare,
  FileText,
  Logs,
  SquareTerminal,
} from "lucide-react";
import type { ReactNode } from "react";

import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import type { ViewerFocus } from "@/lib/viewerFocus";

// Phone layout while a file, the browser, an app or the log is open: a
// bottom bar switches between the chat and the viewer,
// so neither ever covers the other, and opens the files drawer.
export function MobileViewBar({
  active,
  viewer,
  onChat,
  onViewer,
  onFiles,
}: {
  active: "chat" | "viewer";
  viewer: ViewerFocus;
  onChat: () => void;
  onViewer: () => void;
  onFiles: () => void;
}) {
  return (
    <nav
      aria-label={t("views")}
      data-testid="mobile-view-bar"
      className="flex shrink-0 items-stretch border-t border-[var(--color-border)] bg-[var(--color-background)]"
    >
      <Tab selected={active === "chat"} onClick={onChat} label={t("chat")}>
        <MessageSquare />
      </Tab>
      <Tab
        selected={active === "viewer"}
        onClick={onViewer}
        label={
          viewer === "browser"
            ? t("browser")
            : viewer === "app"
              ? t("appsViewerTab")
              : viewer === "log"
                ? t("log")
                : viewer === "terminal"
                  ? t("terminal")
                  : t("file")
        }
      >
        {viewer === "browser" ? (
          <Globe />
        ) : viewer === "app" ? (
          <AppWindow />
        ) : viewer === "log" ? (
          <Logs />
        ) : viewer === "terminal" ? (
          <SquareTerminal />
        ) : (
          <FileText />
        )}
      </Tab>
      <Tab selected={false} onClick={onFiles} label={t("files")}>
        <FolderOpen />
      </Tab>
    </nav>
  );
}

function Tab({
  selected,
  onClick,
  label,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "ui-press flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-caption font-medium transition-[color,transform] duration-(--duration-press) ease-out-soft [&_svg]:h-5 [&_svg]:w-5",
        selected
          ? "text-[var(--color-accent)]"
          : "text-[var(--color-text-dim)] hover:text-[var(--color-text)]",
      )}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}
