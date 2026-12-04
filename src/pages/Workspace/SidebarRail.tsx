import {
  AppWindow,
  CalendarClock,
  FilePlus,
  FolderPlus,
  Laptop,
  PanelLeftOpen,
  Plug,
  Search,
  Shield,
  SquarePen,
  SquareTerminal,
  Upload,
} from "lucide-react";

import { t } from "@/i18n";
import { BrandMark } from "@/components/BrandMark";
import { hasBrandMark } from "@/lib/brandMark";

import type { ExplorerAction } from "./Explorer";
import { RailButton } from "./RailButton";

// The desktop sidebar folded to a column of icons: each button does what its
// row in the open sidebar does.
export function SidebarRail({
  showBrand,
  onOpenSidebar,
  onNewChat,
  onOpenSearch,
  onOpenScheduled,
  onOpenApps,
  onOpenPermissions,
  onOpenConnections,
  onOpenTerminal,
  onOpenCli,
  onExplorerAction,
}: {
  showBrand: boolean;
  onOpenSidebar: () => void;
  onNewChat: () => void;
  onOpenSearch: () => void;
  onOpenScheduled: () => void;
  onOpenApps: () => void;
  onOpenPermissions: () => void;
  onOpenConnections: () => void;
  // null: the account has no tenant to open a terminal in.
  onOpenTerminal: (() => void) | null;
  onOpenCli: () => void;
  onExplorerAction: (action: ExplorerAction) => void;
}) {
  return (
    <div
      data-testid="sidebar-rail"
      className="flex h-full w-12 shrink-0 flex-col items-center gap-1 border-e border-[var(--color-border)] bg-[var(--color-surface)] py-2"
    >
      {showBrand && hasBrandMark() && (
        <span
          data-testid="sidebar-rail-brand"
          className="mb-1 flex size-8 items-center justify-center"
        >
          <BrandMark size={22} className="self-center" />
        </span>
      )}
      <RailButton tooltip={t("openSidebar")} side="end" onClick={onOpenSidebar}>
        <PanelLeftOpen className="ui-flip-rtl" />
      </RailButton>
      <RailButton tooltip={t("newChat")} side="end" onClick={onNewChat}>
        <SquarePen />
      </RailButton>
      <RailButton tooltip={t("searchChats")} side="end" onClick={onOpenSearch}>
        <Search />
      </RailButton>
      <RailButton tooltip={t("scheduled")} side="end" onClick={onOpenScheduled}>
        <CalendarClock />
      </RailButton>
      <RailButton tooltip={t("apps")} side="end" onClick={onOpenApps}>
        <AppWindow />
      </RailButton>
      <RailButton
        tooltip={t("permissions")}
        side="end"
        onClick={onOpenPermissions}
      >
        <Shield />
      </RailButton>
      <RailButton
        tooltip={t("connections")}
        side="end"
        onClick={onOpenConnections}
      >
        <Plug />
      </RailButton>
      {onOpenTerminal !== null && (
        <RailButton
          tooltip={t("openTerminal")}
          side="end"
          onClick={onOpenTerminal}
        >
          <SquareTerminal />
        </RailButton>
      )}
      <RailButton tooltip={t("commandLine")} side="end" onClick={onOpenCli}>
        <Laptop />
      </RailButton>
      <RailButton
        tooltip={t("newFile")}
        side="end"
        onClick={() => onExplorerAction("newFile")}
      >
        <FilePlus />
      </RailButton>
      <RailButton
        tooltip={t("newFolder")}
        side="end"
        onClick={() => onExplorerAction("newFolder")}
      >
        <FolderPlus />
      </RailButton>
      <RailButton
        tooltip={t("uploadFiles")}
        side="end"
        onClick={() => onExplorerAction("upload")}
      >
        <Upload />
      </RailButton>
    </div>
  );
}
