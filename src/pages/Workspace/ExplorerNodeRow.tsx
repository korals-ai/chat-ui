import { useState, type CSSProperties } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronRight,
  Folder,
  Lock,
  LockKeyhole,
  Pin,
} from "lucide-react";
import { type NodeRendererProps } from "react-arborist";
import * as ContextMenu from "@radix-ui/react-context-menu";

import { AgentFileAvatar } from "@/components/agent/AgentFileAvatar";
import { t } from "@/i18n";
import { agentNameOf } from "@/lib/agentIdentity";
import { dirnameOf } from "@/lib/chatInsert";
import { isEditable } from "@/lib/fileAccess";
import { isAgentsRoot, isFixedEntry, isSkillsRoot } from "@/lib/skills";
import { collectDroppedFiles } from "@/lib/upload";
import { cn } from "@/lib/utils";
import type { FileNode } from "@/types";

import { entryMenuActions, fileMeta } from "./entryActions";
import {
  EditInput,
  MenuContent,
  RowKebab,
  RowMenuItems,
} from "./ExplorerRowMenu";
import {
  getFolderColorStyles,
  hasNativeFiles,
  INDENT,
  PENDING_PREFIX,
  type ArbNode,
} from "./explorerTree";
import { FileTypeIcon } from "./fileIcons";
import { RowUploadChip } from "./RowUploadChip";

// One row of the Files tree: a file or folder with its icon, marks
// (private, agent, pinned), drop target, inline rename and the row menu.
export interface NodeRowProps extends NodeRendererProps<ArbNode> {
  activePath: string | null;
  openPaths: ReadonlySet<string>;
  onOpen: (file: FileNode) => void;
  onShareFile: (file: FileNode) => void;
  onDropFiles: (files: File[], baseFolder: string) => void;
  onNewFileIn: (parentPath: string) => void;
  onNewSkill: () => void;
  clearPending: () => void;
  isMobile: boolean;
  availableFolders: string[];
  folderColors: Record<string, string>;
  pinnedPaths: ReadonlySet<string>;
  queryClient: ReturnType<typeof useQueryClient>;
  isRecentUpload: boolean;
  onDismissUpload: () => void;
}

export function NodeRow({
  node,
  style,
  tree,
  dragHandle,
  activePath,
  openPaths,
  onOpen,
  onShareFile,
  onDropFiles,
  onNewFileIn,
  onNewSkill,
  clearPending,
  isMobile,
  availableFolders,
  folderColors,
  pinnedPaths,
  queryClient,
  isRecentUpload,
  onDismissUpload,
}: NodeRowProps) {
  const { data } = node;
  const isDir = data.isDir;
  const active = !isDir && data.path === activePath;
  const openInTab = !isDir && !active && openPaths.has(data.path);

  const isPending = node.id.startsWith(PENDING_PREFIX);
  const isPinned = pinnedPaths.has(data.path);
  const [isDropTarget, setIsDropTarget] = useState(false);
  const fixed = isFixedEntry(data.path, data.file);
  const skillsRoot = isSkillsRoot(data.path);
  const agentsRoot = isAgentsRoot(data.path);
  const readOnly = data.file !== undefined && !isEditable(data.file);
  const folderColorStyles = isDir
    ? getFolderColorStyles(folderColors[data.path] || "gray")
    : undefined;
  const nativeDropFolder = fixed
    ? null
    : isDir
      ? data.path
      : dirnameOf(data.path);

  const actions = entryMenuActions({
    path: data.path,
    isDir,
    file: data.file,
    isPinned,
    queryClient,
    onShareFile,
    onNewFileIn,
    availableFolders,
  });
  const treeActions = {
    ...actions,
    isDir,
    isPinned,
    fixed,
    skillsRoot,
    agentsRoot,
    onNewSkill,
    onNewFolder: () => tree.create({ type: "internal", parentId: node.id }),
    onRename: () => tree.edit(node.id),
    onDelete: () => tree.delete(node.id),
  };

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- pointer surface only: keyboard focus and keys belong to react-arborist's role="treeitem" wrapper and its tree key handler */}
        <div
          ref={dragHandle}
          style={
            {
              ...style,
              paddingLeft: undefined,
              paddingInlineStart: node.level * INDENT + 6,
            } as CSSProperties
          }
          className={cn(
            "group relative flex h-full items-center gap-1.5 rounded-md pe-1.5 text-[12px] select-none",
            !active && "hover:bg-[var(--color-soft)]",
            !active && node.isSelected && "bg-[var(--color-soft)]",
            openInTab && "bg-[var(--color-soft)]/60",
            active &&
              "bg-[var(--color-soft)] text-[var(--color-accent)] ring-1 ring-inset ring-[var(--color-accent)]/30",
            (isDropTarget || (isDir && node.willReceiveDrop)) &&
              "bg-[var(--color-accent)]/10 ring-1 ring-inset ring-[var(--color-accent)]",
          )}
          title={isDir ? `@${data.path}/` : data.path}
          data-testid={`explorer-row-${data.path}`}
          data-active-row={active ? "" : undefined}
          onClick={(e) => {
            e.stopPropagation();
            if (!e.currentTarget.contains(e.target as Node)) return;
            if (isPending) return;
            if (isDir) node.toggle();
            else if (data.file) onOpen(data.file);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (!e.currentTarget.contains(e.target as Node)) return;
            if (!isPending && !fixed) node.edit();
          }}
          onDragOver={(e) => {
            if (nativeDropFolder && hasNativeFiles(e)) {
              e.preventDefault();
              e.dataTransfer.dropEffect = "copy";
              if (!isDropTarget) setIsDropTarget(true);
            }
          }}
          onDragEnter={(e) => {
            if (nativeDropFolder && hasNativeFiles(e)) setIsDropTarget(true);
          }}
          onDragLeave={(e) => {
            const next = e.relatedTarget as Node | null;
            if (!next || !e.currentTarget.contains(next)) {
              setIsDropTarget(false);
            }
          }}
          onDrop={async (e) => {
            setIsDropTarget(false);
            if (nativeDropFolder && hasNativeFiles(e)) {
              e.preventDefault();
              e.stopPropagation();
              const dropped = await collectDroppedFiles(e.dataTransfer);
              if (dropped.length) onDropFiles(dropped, nativeDropFolder);
            }
          }}
        >
          {isDir ? (
            node.isOpen ? (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <ChevronRight className="ui-flip-rtl h-3.5 w-3.5 shrink-0" />
            )
          ) : (
            <span className="inline-block w-3.5" />
          )}
          {!isDir && data.file && agentNameOf(data.path) !== null ? (
            <AgentFileAvatar file={data.file} size="md" />
          ) : (
            <span className="grid h-[26px] w-[25px] shrink-0 place-items-center rounded-[5px] bg-[var(--color-surface-2)]">
              {isDir ? (
                <Folder
                  className={cn(
                    "h-4 w-4",
                    folderColorStyles?.icon || "text-[var(--color-text-dim)]",
                  )}
                />
              ) : (
                <FileTypeIcon name={data.name} className="h-4 w-4" />
              )}
            </span>
          )}
          {node.isEditing ? (
            <EditInput
              defaultValue={data.name}
              onSubmit={(v) => {
                const trimmed = v.trim();
                if (!trimmed) {
                  node.reset();
                  if (isPending) clearPending();
                  return;
                }
                node.submit(trimmed);
              }}
              onCancel={() => {
                node.reset();
                if (isPending) clearPending();
              }}
            />
          ) : (
            // The auto direction sits on an inner <bdi>, not on the line: the
            // line keeps the row's direction, so it sits beside the icon,
            // while a name in the other script still reads in its own order.
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className={cn("truncate", !isDir && "font-medium")}>
                <bdi dir="auto">{data.name}</bdi>
              </span>
              {!isDir && data.file && (
                <span className="truncate text-caption font-normal text-[var(--color-text-dim)]">
                  <bdi dir="auto">{fileMeta(data.file)}</bdi>
                </span>
              )}
            </span>
          )}
          {readOnly && !node.isEditing && (
            <LockKeyhole
              className="h-3 w-3 shrink-0 text-[var(--color-text-dim)]"
              aria-label={t("readOnly")}
              data-testid="read-only-indicator"
            />
          )}
          {data.file?.visibility === "private" && !node.isEditing && (
            <Lock
              className="h-3 w-3 shrink-0 text-[var(--color-text-dim)]"
              aria-label={t("filesPrivateIndicator")}
              data-testid="private-indicator"
            />
          )}
          {isPinned && !node.isEditing && (
            <Pin
              className="h-3 w-3 shrink-0 -rotate-45 fill-current text-[var(--color-accent)]"
              aria-label={t("pinned")}
            />
          )}
          {isRecentUpload && !isDir && !isPending && !node.isEditing && (
            <RowUploadChip
              onAdd={actions.onAddToChat}
              onDismiss={onDismissUpload}
            />
          )}
          {!isPending && !node.isEditing && (
            <RowKebab
              {...treeActions}
              path={data.path}
              alwaysVisible={isMobile}
              folderColors={folderColors}
            />
          )}
        </div>
      </ContextMenu.Trigger>
      {!isPending && (
        <ContextMenu.Portal>
          <MenuContent>
            <RowMenuItems
              kind="context"
              {...treeActions}
              folderPath={data.path}
              folderColors={folderColors}
            />
          </MenuContent>
        </ContextMenu.Portal>
      )}
    </ContextMenu.Root>
  );
}
