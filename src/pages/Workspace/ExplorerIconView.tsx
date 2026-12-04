import { useState } from "react";
import { useDrag, useDrop } from "react-dnd";
import {
  ChevronLeft,
  ChevronRight,
  Folder,
  Lock,
  LockKeyhole,
  Pin,
} from "lucide-react";
import * as ContextMenu from "@radix-ui/react-context-menu";

import { AgentFileAvatar } from "@/components/agent/AgentFileAvatar";
import { t } from "@/i18n";
import { isEditable } from "@/lib/fileAccess";
import { agentNameOf } from "@/lib/agentIdentity";
import { isAgentsRoot, isFixedEntry, isSkillsRoot } from "@/lib/skills";
import { collectDroppedFiles } from "@/lib/upload";
import { cn } from "@/lib/utils";
import type { FileNode } from "@/types";

import {
  ARBORIST_NODE_TYPE,
  arbIdToPath,
  type ArboristDragItem,
} from "./dndTypes";
import { entryMenuActions, fileMeta } from "./entryActions";
import { entriesAt, folderTrail } from "./explorerIconGrid";
import {
  EditInput,
  MenuContent,
  RowKebab,
  RowMenuItems,
} from "./ExplorerRowMenu";
import {
  getFolderColorStyles,
  hasNativeFiles,
  parentOf,
  type ArbNode,
} from "./explorerTree";
import { FileTypeIcon } from "./fileIcons";

interface ExplorerIconViewProps {
  nodes: ArbNode[];
  folder: string;
  onFolderChange: (folder: string) => void;
  activePath: string | null;
  openPaths: ReadonlySet<string>;
  onOpen: (file: FileNode) => void;
  creatingFolder: boolean;
  onCreateFolder: (name: string) => void;
  onCancelCreateFolder: () => void;
  renamingPath: string | null;
  onStartRename: (path: string) => void;
  onRename: (path: string, name: string) => void;
  onCancelRename: () => void;
  onDelete: (entry: ArbNode) => void;
  onNewFolderIn: (folder: string) => void;
  onMoveEntry: (fromPath: string, toFolder: string) => void;
  onDropFiles: (files: File[], baseFolder: string) => void;
  onShareFile: (file: FileNode) => void;
  onNewFileIn: (parentPath: string) => void;
  onNewSkill: () => void;
  isMobile: boolean;
  availableFolders: string[];
  folderColors: Record<string, string>;
  pinnedPaths: ReadonlySet<string>;
  queryClient: Parameters<typeof entryMenuActions>[0]["queryClient"];
}

export function ExplorerIconView(props: ExplorerIconViewProps) {
  const { nodes, folder, onFolderChange, creatingFolder } = props;
  const entries = entriesAt(nodes, folder) ?? [];
  const trail = folderTrail(nodes, folder);

  return (
    <div className="flex h-full flex-col" data-testid="explorer-icon-view">
      {folder && (
        <nav
          aria-label={t("files")}
          className="flex h-8 shrink-0 items-center gap-0.5 px-1.5 text-[12px]"
        >
          <button
            type="button"
            aria-label={t("folderUp")}
            title={t("folderUp")}
            data-testid="explorer-icon-up"
            onClick={() => onFolderChange(parentOf(folder))}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--color-text-dim)] hover:bg-[var(--color-soft)] hover:text-[var(--color-text)]"
          >
            <ChevronLeft className="ui-flip-rtl h-4 w-4" />
          </button>
          <ol className="flex min-w-0 flex-1 items-center gap-0.5 overflow-hidden">
            <Crumb
              label={t("files")}
              current={!folder}
              onClick={() => onFolderChange("")}
            />
            {trail.map((crumb, i) => (
              <li
                key={crumb.path}
                className="flex min-w-0 items-center gap-0.5"
              >
                <ChevronRight
                  aria-hidden
                  className="ui-flip-rtl h-3 w-3 shrink-0 text-[var(--color-text-dim)]"
                />
                <CrumbButton
                  label={crumb.name}
                  current={i === trail.length - 1}
                  onClick={() => onFolderChange(crumb.path)}
                />
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-2">
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(68px,1fr))] gap-1">
          {creatingFolder && (
            <li className="flex flex-col items-center gap-1 rounded-lg p-1.5">
              <FolderGlyph colorName="gray" />
              <EditInput
                defaultValue=""
                onSubmit={(v) => props.onCreateFolder(v.trim())}
                onCancel={props.onCancelCreateFolder}
              />
            </li>
          )}
          {entries.map((entry) => (
            <IconTile key={entry.id} entry={entry} {...props} />
          ))}
        </ul>
        {entries.length === 0 && !creatingFolder && folder && (
          <p className="px-3 py-4 text-center text-[13px] text-[var(--color-text-dim)]">
            {t("emptyFolder")}
          </p>
        )}
      </div>
    </div>
  );
}

function Crumb({
  label,
  current,
  onClick,
}: {
  label: string;
  current: boolean;
  onClick: () => void;
}) {
  return (
    <li className="flex min-w-0 items-center">
      <CrumbButton label={label} current={current} onClick={onClick} />
    </li>
  );
}

function CrumbButton({
  label,
  current,
  onClick,
}: {
  label: string;
  current: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={current ? "location" : undefined}
      className={cn(
        "min-w-0 truncate rounded px-1.5 py-0.5 hover:bg-[var(--color-soft)]",
        current
          ? "font-medium text-[var(--color-text)]"
          : "text-[var(--color-text-dim)]",
      )}
    >
      <bdi dir="auto">{label}</bdi>
    </button>
  );
}

function FolderGlyph({ colorName }: { colorName: string }) {
  const styles = getFolderColorStyles(colorName);
  return (
    <span className="grid h-12 w-12 place-items-center">
      <Folder
        aria-hidden
        className={cn("h-11 w-11", styles?.icon)}
        fill="currentColor"
        fillOpacity={0.18}
        strokeWidth={1.5}
      />
    </span>
  );
}

function IconTile({
  entry,
  folderColors,
  pinnedPaths,
  activePath,
  openPaths,
  renamingPath,
  isMobile,
  ...props
}: ExplorerIconViewProps & { entry: ArbNode }) {
  const { path, isDir, file, name } = entry;
  const fixed = isFixedEntry(path, file);
  const isPinned = pinnedPaths.has(path);
  const active = !isDir && path === activePath;
  const openInTab = !isDir && !active && openPaths.has(path);
  const readOnly = file !== undefined && !isEditable(file);
  const renaming = renamingPath === path;
  const [nativeDropOver, setNativeDropOver] = useState(false);

  const arbId = `${isDir ? "dir" : "file"}:${path}`;
  const [, dragRef] = useDrag<ArboristDragItem, void, unknown>(
    () => ({
      type: ARBORIST_NODE_TYPE,
      item: { id: arbId, dragIds: [arbId] },
      canDrag: !fixed && !renaming,
    }),
    [arbId, fixed, renaming],
  );
  const [{ moveOver }, dropRef] = useDrop<
    ArboristDragItem,
    void,
    { moveOver: boolean }
  >(
    () => ({
      accept: ARBORIST_NODE_TYPE,
      canDrop: (item) => isDir && !fixed && !item.dragIds.includes(arbId),
      drop: (item) => {
        for (const id of item.dragIds) {
          const dragged = arbIdToPath(id);
          if (dragged) props.onMoveEntry(dragged.path, path);
        }
      },
      collect: (monitor) => ({
        moveOver: monitor.isOver() && monitor.canDrop(),
      }),
    }),
    [isDir, fixed, arbId, path, props.onMoveEntry],
  );

  const actions = entryMenuActions({
    path,
    isDir,
    file,
    isPinned,
    queryClient: props.queryClient,
    onShareFile: props.onShareFile,
    onNewFileIn: props.onNewFileIn,
    availableFolders: props.availableFolders,
  });
  const menuActions = {
    ...actions,
    isDir,
    isPinned,
    fixed,
    skillsRoot: isSkillsRoot(path),
    agentsRoot: isAgentsRoot(path),
    onNewSkill: props.onNewSkill,
    onNewFolder: () => props.onNewFolderIn(path),
    onRename: () => props.onStartRename(path),
    onDelete: () => props.onDelete(entry),
  };

  const open = () => {
    if (renaming) return;
    if (isDir) props.onFolderChange(path);
    else if (file) props.onOpen(file);
  };

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>
        <li
          ref={(el) => {
            dragRef(el);
            dropRef(el);
          }}
          data-testid={`explorer-icon-${path}`}
          data-active-row={active ? "" : undefined}
          title={isDir ? `@${path}/` : path}
          className={cn(
            "group relative flex flex-col items-center rounded-lg",
            !active && "hover:bg-[var(--color-soft)]",
            openInTab && "bg-[var(--color-soft)]/60",
            active &&
              "bg-[var(--color-soft)] text-[var(--color-accent)] ring-1 ring-inset ring-[var(--color-accent)]/30",
            (moveOver || nativeDropOver) &&
              "bg-[var(--color-accent)]/10 ring-1 ring-inset ring-[var(--color-accent)]",
          )}
          onDragOver={(e) => {
            if (isDir && !fixed && hasNativeFiles(e)) {
              e.preventDefault();
              e.stopPropagation();
              e.dataTransfer.dropEffect = "copy";
              if (!nativeDropOver) setNativeDropOver(true);
            }
          }}
          onDragLeave={(e) => {
            const next = e.relatedTarget as Node | null;
            if (!next || !e.currentTarget.contains(next))
              setNativeDropOver(false);
          }}
          onDrop={async (e) => {
            setNativeDropOver(false);
            if (isDir && !fixed && hasNativeFiles(e)) {
              e.preventDefault();
              e.stopPropagation();
              const dropped = await collectDroppedFiles(e.dataTransfer);
              if (dropped.length) props.onDropFiles(dropped, path);
            }
          }}
        >
          <button
            type="button"
            onClick={open}
            className="flex w-full flex-col items-center gap-1 rounded-lg px-1 pt-1.5 pb-1 text-center outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
          >
            <span className="relative">
              {isDir ? (
                <FolderGlyph colorName={folderColors[path] || "gray"} />
              ) : file && agentNameOf(path) !== null ? (
                <AgentFileAvatar file={file} size="xl" />
              ) : (
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-[var(--color-surface-2)]">
                  <FileTypeIcon name={name} className="h-6 w-6" />
                </span>
              )}
              <span className="absolute -end-1 -bottom-0.5 flex gap-0.5">
                {readOnly && (
                  <LockKeyhole
                    className="h-3 w-3 text-[var(--color-text-dim)]"
                    aria-label={t("readOnly")}
                  />
                )}
                {file?.visibility === "private" && (
                  <Lock
                    className="h-3 w-3 text-[var(--color-text-dim)]"
                    aria-label={t("filesPrivateIndicator")}
                  />
                )}
                {isPinned && (
                  <Pin
                    className="h-3 w-3 -rotate-45 fill-current text-[var(--color-accent)]"
                    aria-label={t("pinned")}
                  />
                )}
              </span>
            </span>
            {!renaming && (
              <span className="line-clamp-2 w-full text-[12px] leading-tight break-words">
                <bdi dir="auto">{name}</bdi>
              </span>
            )}
            {!renaming && !isDir && file && (
              <span className="sr-only">{fileMeta(file)}</span>
            )}
          </button>
          {renaming && (
            <div className="flex w-full px-1 pb-1">
              <EditInput
                defaultValue={name}
                onSubmit={(v) => props.onRename(path, v.trim())}
                onCancel={props.onCancelRename}
              />
            </div>
          )}
          {!renaming && (
            <span className="absolute end-0 top-0">
              <RowKebab
                {...menuActions}
                path={path}
                alwaysVisible={isMobile}
                folderColors={folderColors}
              />
            </span>
          )}
        </li>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <MenuContent>
          <RowMenuItems
            kind="context"
            {...menuActions}
            folderPath={path}
            folderColors={folderColors}
          />
        </MenuContent>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
