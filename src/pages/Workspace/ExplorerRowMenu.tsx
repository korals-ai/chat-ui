import { useEffect, useRef } from "react";
import {
  Download,
  FolderOpen,
  MoreVertical,
  Pin,
  PinOff,
  Sparkles,
  Users,
} from "lucide-react";
import * as ContextMenu from "@radix-ui/react-context-menu";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

import { t, type MessageKey } from "@/i18n";
import { cn } from "@/lib/utils";

import { folderColorPresets } from "./explorerTree";

const FOLDER_COLOR_LABEL: Record<string, MessageKey> = {
  gray: "filesFolderColorGray",
  blue: "filesFolderColorBlue",
  purple: "filesFolderColorPurple",
  pink: "filesFolderColorPink",
  red: "filesFolderColorRed",
  orange: "filesFolderColorOrange",
  green: "filesFolderColorGreen",
  cyan: "filesFolderColorCyan",
};

function folderColorLabel(name: string): string {
  const key = FOLDER_COLOR_LABEL[name];
  return key ? t(key) : name;
}

export interface RowMenuActions {
  isDir: boolean;
  isPinned: boolean;
  fixed: boolean;
  skillsRoot: boolean;
  // The agents folder: a member adds role files in it, nothing else.
  agentsRoot: boolean;
  onNewSkill: () => void;
  onTogglePin: () => void;
  onShare: () => void;
  onAddToChat: () => void;
  onNewFile: () => void;
  onNewFolder: () => void;
  onRename: () => void;
  onDelete: () => void;
  onDownload: () => void;
  onMove: (targetFolder: string) => void;
  availableFolders: string[];
  onSetFolderColor?: (color: string) => void;
}

export function RowKebab({
  isDir,
  path,
  alwaysVisible,
  isPinned,
  fixed,
  skillsRoot,
  agentsRoot,
  onNewSkill,
  onTogglePin,
  onShare,
  onAddToChat,
  onNewFile,
  onNewFolder,
  onRename,
  onDelete,
  onDownload,
  onMove,
  availableFolders,
  onSetFolderColor,
  folderColors,
}: RowMenuActions & {
  path: string;
  alwaysVisible: boolean;
  folderColors?: Record<string, string>;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={t("filesRowActions", { path })}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--color-text-dim)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]",
            alwaysVisible
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100",
          )}
        >
          <MoreVertical className="h-4 w-4" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="min-w-[180px] rounded border border-[var(--color-border)] bg-[var(--color-surface)] p-1 text-[13px] shadow-lg"
        >
          <RowMenuItems
            kind="dropdown"
            isDir={isDir}
            isPinned={isPinned}
            fixed={fixed}
            skillsRoot={skillsRoot}
            agentsRoot={agentsRoot}
            onNewSkill={onNewSkill}
            onTogglePin={onTogglePin}
            onShare={onShare}
            onAddToChat={onAddToChat}
            onNewFile={onNewFile}
            onNewFolder={onNewFolder}
            onRename={onRename}
            onDelete={onDelete}
            onDownload={onDownload}
            onMove={onMove}
            availableFolders={availableFolders}
            onSetFolderColor={onSetFolderColor}
            folderPath={path}
            folderColors={folderColors}
          />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function RowMoveSubmenu({
  kind,
  folders,
  onMove,
}: {
  kind: "context" | "dropdown";
  folders: string[];
  onMove: (folder: string) => void;
}) {
  const RootComponent = kind === "context" ? ContextMenu.Sub : DropdownMenu.Sub;
  const TriggerComponent =
    kind === "context" ? ContextMenu.SubTrigger : DropdownMenu.SubTrigger;
  const ContentComponent =
    kind === "context" ? ContextMenu.SubContent : DropdownMenu.SubContent;
  const ItemComponent =
    kind === "context" ? ContextMenu.Item : DropdownMenu.Item;

  return (
    <RootComponent>
      <TriggerComponent
        className={cn(
          "flex cursor-pointer items-center rounded px-2 py-1.5 outline-none select-none data-[highlighted]:bg-[var(--color-surface-2)]",
        )}
      >
        <FolderOpen className="h-4 w-4 me-2" /> {t("filesMoveTo")}
      </TriggerComponent>
      <ContentComponent
        className="min-w-[200px] rounded border border-[var(--color-border)] bg-[var(--color-surface)] p-1 text-[13px] shadow-lg"
        sideOffset={8}
      >
        {folders.map((folder) => {
          const isRoot = folder === "";
          const depth = isRoot ? 0 : folder.split("/").length - 1;
          const indent = depth * 12;
          const displayName = isRoot ? t("filesRootFolder") : folder;

          return (
            <ItemComponent
              key={folder || "root"}
              onSelect={() => onMove(folder)}
              className={cn(
                "flex cursor-pointer items-center rounded px-2 py-1.5 outline-none select-none",
                "data-[highlighted]:bg-[var(--color-surface-2)]",
              )}
              style={{ paddingLeft: `${8 + indent}px` }}
            >
              <span className="text-[var(--color-text-dim)] text-xs me-1.5">
                {displayName}
              </span>
            </ItemComponent>
          );
        })}
      </ContentComponent>
    </RootComponent>
  );
}

function RowColorSubmenu({
  kind,
  currentColor,
  onColorSelect,
}: {
  kind: "context" | "dropdown";
  currentColor: string;
  onColorSelect: (color: string) => void;
}) {
  const RootComponent = kind === "context" ? ContextMenu.Sub : DropdownMenu.Sub;
  const TriggerComponent =
    kind === "context" ? ContextMenu.SubTrigger : DropdownMenu.SubTrigger;
  const ContentComponent =
    kind === "context" ? ContextMenu.SubContent : DropdownMenu.SubContent;
  const ItemComponent =
    kind === "context" ? ContextMenu.Item : DropdownMenu.Item;

  return (
    <RootComponent>
      <TriggerComponent
        className={cn(
          "flex cursor-pointer items-center rounded px-2 py-1.5 outline-none select-none data-[highlighted]:bg-[var(--color-surface-2)]",
        )}
      >
        <div className="h-4 w-4 rounded-full bg-blue-500 me-2" />{" "}
        {t("filesFolderColor")}
      </TriggerComponent>
      <ContentComponent
        className="rounded border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-lg"
        sideOffset={8}
      >
        <div className="grid grid-cols-4 gap-2">
          {folderColorPresets.map((preset) => (
            <ItemComponent
              key={preset.name}
              onSelect={() => onColorSelect(preset.name)}
              className={cn(
                "h-6 w-6 rounded-full cursor-pointer hover:ring-2 hover:ring-[var(--color-accent)]",
                preset.bg,
                currentColor === preset.name &&
                  "ring-2 ring-[var(--color-accent)]",
              )}
              title={folderColorLabel(preset.name)}
            />
          ))}
        </div>
      </ContentComponent>
    </RootComponent>
  );
}

export function RowMenuItems({
  kind,
  isDir,
  isPinned,
  fixed,
  skillsRoot,
  agentsRoot,
  onNewSkill,
  onTogglePin,
  onShare,
  onAddToChat,
  onNewFile,
  onNewFolder,
  onRename,
  onDelete,
  onDownload,
  onMove,
  availableFolders,
  onSetFolderColor,
  folderPath,
  folderColors,
}: RowMenuActions & {
  kind: "context" | "dropdown";
  folderPath?: string;
  folderColors?: Record<string, string>;
}) {
  const currentFolderColor =
    isDir && folderPath ? folderColors?.[folderPath] || "gray" : "gray";

  return (
    <>
      {skillsRoot && (
        <>
          <RowMenuItem kind={kind} onSelect={onNewSkill}>
            <Sparkles className="h-4 w-4 me-2 inline" /> {t("filesNewSkill")}
          </RowMenuItem>
          <RowMenuSeparator kind={kind} />
        </>
      )}
      {isDir && !fixed && (
        <>
          <RowMenuItem kind={kind} onSelect={onNewFile}>
            {t("filesMenuNewFile")}
          </RowMenuItem>
          <RowMenuItem kind={kind} onSelect={onNewFolder}>
            {t("filesMenuNewFolder")}
          </RowMenuItem>
          <RowMenuSeparator kind={kind} />
        </>
      )}
      {agentsRoot && (
        <>
          <RowMenuItem kind={kind} onSelect={onNewFile}>
            {t("filesMenuNewFile")}
          </RowMenuItem>
          <RowMenuSeparator kind={kind} />
        </>
      )}
      {!skillsRoot && !agentsRoot && (
        <RowMenuItem kind={kind} onSelect={onTogglePin}>
          {isPinned ? (
            <>
              <PinOff className="h-4 w-4 me-2 inline" /> {t("filesUnpin")}
            </>
          ) : (
            <>
              <Pin className="h-4 w-4 me-2 inline" /> {t("filesPinToTop")}
            </>
          )}
        </RowMenuItem>
      )}
      <RowMenuItem kind={kind} onSelect={onAddToChat}>
        {t("filesMenuAddToChat")}
      </RowMenuItem>
      {!fixed && (
        <>
          <RowMenuSeparator kind={kind} />
          <RowMenuItem kind={kind} onSelect={onShare}>
            <Users className="h-4 w-4 me-2 inline" /> {t("filesWhoCanSee")}
          </RowMenuItem>
        </>
      )}
      {!isDir && (
        <RowMenuItem kind={kind} onSelect={onDownload}>
          <Download className="h-4 w-4 me-2 inline" /> {t("download")}
        </RowMenuItem>
      )}
      {isDir && !fixed && onSetFolderColor && (
        <>
          <RowMenuSeparator kind={kind} />
          <RowColorSubmenu
            kind={kind}
            currentColor={currentFolderColor}
            onColorSelect={onSetFolderColor}
          />
        </>
      )}
      {!fixed && availableFolders.length > 0 && (
        <>
          <RowMenuSeparator kind={kind} />
          <RowMoveSubmenu
            kind={kind}
            folders={availableFolders}
            onMove={onMove}
          />
        </>
      )}
      {!fixed && (
        <>
          <RowMenuSeparator kind={kind} />
          <RowMenuItem kind={kind} onSelect={onRename}>
            {t("filesRename")}
          </RowMenuItem>
          <RowMenuItem kind={kind} variant="danger" onSelect={onDelete}>
            {t("filesDelete")}
          </RowMenuItem>
        </>
      )}
    </>
  );
}

function RowMenuItem({
  kind,
  onSelect,
  variant,
  children,
}: {
  kind: "context" | "dropdown";
  onSelect: () => void;
  variant?: "danger";
  children: React.ReactNode;
}) {
  const className = cn(
    "flex cursor-pointer items-center rounded px-2 py-1.5 outline-none select-none",
    "data-[highlighted]:bg-[var(--color-surface-2)]",
    variant === "danger" && "text-red-400",
  );
  if (kind === "context") {
    return (
      <ContextMenu.Item onSelect={onSelect} className={className}>
        {children}
      </ContextMenu.Item>
    );
  }
  return (
    <DropdownMenu.Item onSelect={onSelect} className={className}>
      {children}
    </DropdownMenu.Item>
  );
}

function RowMenuSeparator({ kind }: { kind: "context" | "dropdown" }) {
  if (kind === "context") {
    return (
      <ContextMenu.Separator className="my-1 h-px bg-[var(--color-border)]" />
    );
  }
  return (
    <DropdownMenu.Separator className="my-1 h-px bg-[var(--color-border)]" />
  );
}

export function EditInput({
  defaultValue,
  onSubmit,
  onCancel,
}: {
  defaultValue: string;
  onSubmit: (v: string) => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    const dot = el.value.lastIndexOf(".");
    if (dot > 0) el.setSelectionRange(0, dot);
    else el.select();
  }, []);
  return (
    <input
      ref={ref}
      dir="auto"
      defaultValue={defaultValue}
      className="h-6 min-w-0 flex-1 rounded border border-[var(--color-accent)] bg-[var(--color-surface)] px-1 text-[13px] text-[var(--color-foreground)] outline-none"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onSubmit(e.currentTarget.value);
        } else if (e.key === "Escape") {
          e.preventDefault();
          onCancel();
        }
      }}
      onBlur={(e) => {
        const v = e.currentTarget.value;
        if (v.trim()) onSubmit(v);
        else onCancel();
      }}
    />
  );
}

export function MenuContent({ children }: { children: React.ReactNode }) {
  return (
    <ContextMenu.Content className="min-w-[160px] rounded border border-[var(--color-border)] bg-[var(--color-surface)] p-1 text-xs shadow-lg">
      {children}
    </ContextMenu.Content>
  );
}

export function MenuItem({
  children,
  onSelect,
  variant,
}: {
  children: React.ReactNode;
  onSelect: () => void;
  variant?: "danger";
}) {
  return (
    <ContextMenu.Item
      onSelect={onSelect}
      className={cn(
        "flex cursor-pointer items-center rounded px-2 py-1 outline-none select-none",
        "data-[highlighted]:bg-[var(--color-surface-2)]",
        variant === "danger" && "text-red-400",
      )}
    >
      {children}
    </ContextMenu.Item>
  );
}
