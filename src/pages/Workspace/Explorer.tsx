import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, PanelLeftClose } from "lucide-react";
import {
  Tree,
  type CreateHandler,
  type DeleteHandler,
  type MoveHandler,
  type RenameHandler,
  type TreeApi,
} from "react-arborist";
import { useDragDropManager } from "react-dnd";
import * as ContextMenu from "@radix-ui/react-context-menu";

import { locale, t } from "@/i18n";
import {
  api,
  WorkspaceWarmingError,
  type UploadFile as APIUploadFile,
} from "@/lib/api";
import { useWarmingStalled, warmingCause } from "@/lib/workspaceStart";
import { WorkspaceStarting } from "@/components/WorkspaceStarting";
import { useExplorerView } from "@/lib/explorerView";
import { TEAM_ROOTS, isFixedEntry } from "@/lib/skills";
import { collectDroppedFiles, filesToUploads } from "@/lib/upload";
import { useIsMobile } from "@/lib/useIsMobile";
import { cn } from "@/lib/utils";
import {
  folderOf,
  invalidateFoldersOf,
  searchedFolders,
} from "@/lib/workspaceFolders";
import type { FileNode } from "@/types";

import { MenuContent, MenuItem } from "./ExplorerRowMenu";
import { ExplorerHeaderButtons } from "./ExplorerHeaderButtons";
import {
  ExplorerRowProvider,
  ExplorerTreeRow,
  type ExplorerRowContextValue,
} from "./ExplorerTreeRow";
import { useExplorerEntryOps } from "./useExplorerEntryOps";
import { useExplorerListings } from "./useExplorerListings";
import { useRecentUploads } from "./useRecentUploads";
import { useResolvableUpload } from "./useResolvableUpload";
import { ExplorerIconView } from "./ExplorerIconView";
import { NewFileDialog } from "./NewFileDialog";
import { NewSkillDialog } from "./NewSkillDialog";
import ShareFileDialog from "./ShareFileDialog";
import {
  buildArbTree,
  extractFolders,
  hasNativeFiles,
  injectPending,
  joinPath,
  parentOf,
  sortPinnedFirst,
  INDENT,
  PENDING_PREFIX,
  ROW_HEIGHT,
  type ArbNode,
  type Pending,
} from "./explorerTree";

interface ExplorerProps {
  activePath: string | null;
  revealSeq?: number;
  shakeSeq?: number;
  openPaths?: ReadonlySet<string>;
  onOpen: (file: FileNode) => void;
  onClose?: () => void;
  headerless?: boolean;
  enabled?: boolean;
  requireAuth?: () => boolean;
}

// What the sidebar and its rail ask the Files panel to start.
export type ExplorerAction = "newFile" | "newFolder" | "upload";

export interface ExplorerHandle {
  createFile: () => void;
  createFolder: () => void;
  pickFiles: () => void;
}

const EMPTY_PATHS: ReadonlySet<string> = new Set();

function ExplorerInner(
  {
    activePath,
    revealSeq = 0,
    shakeSeq = 0,
    openPaths = EMPTY_PATHS,
    onOpen,
    onClose,
    headerless,
    enabled = true,
    requireAuth,
  }: ExplorerProps,
  forwardedRef: React.Ref<ExplorerHandle>,
) {
  const gate = useCallback(() => requireAuth?.() ?? true, [requireAuth]);
  const queryClient = useQueryClient();
  const dndManager = useDragDropManager();
  const isMobile = useIsMobile();
  const iconGrid = useExplorerView((s) => s.view) !== "tree";
  const [iconFolder, setIconFolder] = useState("");
  const [iconCreatingFolder, setIconCreatingFolder] = useState(false);
  const [iconRenaming, setIconRenaming] = useState<string | null>(null);
  const changeIconFolder = useCallback((folder: string) => {
    setIconFolder(folder);
    setIconCreatingFolder(false);
    setIconRenaming(null);
  }, []);
  const targetFolder = iconGrid ? iconFolder : "";

  // The folders the member opened: listed and polled while open.
  const [openFolders, setOpenFolders] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const treeApiRef = useRef<TreeApi<ArbNode> | null>(null);
  const [newSkillOpen, setNewSkillOpen] = useState(false);
  const {
    root: rootResult,
    listings,
    files,
  } = useExplorerListings({
    openFolders,
    iconGrid,
    iconFolder,
    newSkillOpen,
    activePath,
    enabled,
  });
  const isLoading = rootResult.isLoading;
  const filesUnreachable = rootResult.isError;
  const filesFailure = rootResult.failureReason;

  const filesWarming = filesFailure instanceof WorkspaceWarmingError;
  const warmingStalled = useWarmingStalled(filesWarming);

  const { data: folderColors = {} } = useQuery({
    queryKey: ["folderColors"],
    queryFn: api.getFolderColors,
    enabled,
    staleTime: Infinity,
  });

  const { data: pins = [] } = useQuery({
    queryKey: ["pins"],
    queryFn: api.getPins,
    enabled,
    staleTime: Infinity,
  });
  const pinnedPaths = useMemo(() => new Set([...TEAM_ROOTS, ...pins]), [pins]);

  // A path the member cannot rename or move, nor move anything into.
  const isFixedPath = useMemo(() => {
    const byPath = new Map(files.map((f) => [f.path, f]));
    return (path: string) => isFixedEntry(path, byPath.get(path));
  }, [files]);
  const [pending, setPending] = useState<Pending | null>(null);
  const clearPending = useCallback(() => setPending(null), []);

  const [newFileParent, setNewFileParent] = useState<string | null>(null);
  const openNewFileDialog = useCallback(
    (parentPath: string) => {
      if (!gate()) return;
      setNewFileParent(parentPath);
    },
    [gate],
  );

  const openNewSkillDialog = useCallback(() => {
    if (!gate()) return;
    setNewSkillOpen(true);
  }, [gate]);

  const treeData = useMemo(() => {
    const list = buildArbTree(listings, openFolders);
    if (pending) injectPending(list, pending);
    return sortPinnedFirst(list, pinnedPaths);
  }, [listings, openFolders, pending, pinnedPaths]);

  // A folder the member opens is listed (and polled while open); one they
  // close stops polling and keeps its last listing.
  const onToggle = useCallback((id: string) => {
    const node = treeApiRef.current?.get(id);
    if (!node?.data.isDir) return;
    const { path } = node.data;
    const open = node.isOpen;
    setOpenFolders((prev) => {
      if (prev.has(path) === open) return prev;
      const next = new Set(prev);
      if (open) next.add(path);
      else next.delete(path);
      return next;
    });
  }, []);

  const invalidate = useCallback(
    (paths: readonly string[]) => invalidateFoldersOf(queryClient, paths),
    [queryClient],
  );
  const { createEntry, renameEntry, moveEntry, deleteNodes } =
    useExplorerEntryOps({ invalidate, isFixedPath });

  const {
    recent: recentUploads,
    markRecent,
    dismiss: dismissRecentUpload,
  } = useRecentUploads();

  const handleWritten = useCallback(
    (nodes: FileNode[]) => {
      markRecent(nodes.filter((f) => !f.is_dir).map((f) => f.path));
    },
    [markRecent],
  );
  const uploadMutation = useResolvableUpload(handleWritten);
  const startUpload = useCallback(
    (rawFiles: File[], baseFolder: string) => {
      if (!rawFiles.length) return;
      if (!gate()) return;
      const uploads: APIUploadFile[] = filesToUploads(rawFiles, baseFolder);
      uploadMutation.mutate(uploads);
    },
    [uploadMutation, gate],
  );

  const onCreate: CreateHandler<ArbNode> = useCallback(
    ({ parentNode, type }) => {
      const parentPath = parentNode?.data.path ?? "";
      const id = `${PENDING_PREFIX}${Date.now()}`;
      setPending({ id, parentPath, type });
      return { id };
    },
    [],
  );

  const onRename: RenameHandler<ArbNode> = useCallback(
    async ({ id, name, node }) => {
      const trimmed = name.trim();
      if (id.startsWith(PENDING_PREFIX)) {
        if (trimmed && pending) {
          await createEntry(
            joinPath(pending.parentPath, trimmed),
            pending.type,
          );
        }
        setPending(null);
        return;
      }
      await renameEntry(node.data.path, node.data.name, trimmed);
    },
    [pending, createEntry, renameEntry],
  );

  const onMove: MoveHandler<ArbNode> = useCallback(
    async ({ dragNodes, parentNode }) => {
      const toParent = parentNode?.data.path ?? "";
      for (const dragged of dragNodes) {
        const { path, name } = dragged.data;
        if (!path || isFixedEntry(path, dragged.data.file)) continue;
        await moveEntry(path, toParent, name);
      }
    },
    [moveEntry],
  );

  const onDelete: DeleteHandler<ArbNode> = useCallback(
    ({ nodes }) => deleteNodes(nodes.map((n) => n.data)),
    [deleteNodes],
  );

  const listRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [rootDropActive, setRootDropActive] = useState(false);
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ width: el.clientWidth, height: el.clientHeight });
    });
    ro.observe(el);
    setSize({ width: el.clientWidth, height: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const [shareFileTarget, setShareFileTarget] = useState<FileNode | null>(null);

  const knownPaths = useMemo(() => new Set(files.map((f) => f.path)), [files]);
  const lastRevealRef = useRef<{ path: string | null; seq: number }>({
    path: null,
    seq: -1,
  });
  const lastShakeRef = useRef<number>(shakeSeq);
  useEffect(() => {
    if (!activePath) {
      lastRevealRef.current = { path: null, seq: revealSeq };
      lastShakeRef.current = shakeSeq;
      return;
    }
    const last = lastRevealRef.current;
    const pathChanged = last.path !== activePath;
    const revealAdvanced = last.seq !== revealSeq;
    const wantShake = lastShakeRef.current !== shakeSeq;
    if (!pathChanged && !revealAdvanced && !wantShake) return;
    const tree = treeApiRef.current;
    if (!iconGrid && !tree) return;
    if (!knownPaths.has(activePath)) return;
    const id = `file:${activePath}`;
    lastRevealRef.current = { path: activePath, seq: revealSeq };
    if ((pathChanged || revealAdvanced) && tree) {
      tree.openParents(id);
      void tree.scrollTo(id, "center");
    }
    if (wantShake) {
      lastShakeRef.current = shakeSeq;
      requestAnimationFrame(() => {
        const row =
          listRef.current?.querySelector<HTMLElement>("[data-active-row]");
        if (!row) return;
        row.classList.remove("ui-shake");
        void row.offsetWidth;
        row.classList.add("ui-shake");
      });
    }
  }, [activePath, revealSeq, shakeSeq, knownPaths, size.height, iconGrid]);

  // The icon view follows the open file to its folder, once per open or
  // reveal; adjusted during render, so the first paint already shows it.
  const revealKey =
    activePath && knownPaths.has(activePath)
      ? `${revealSeq}:${activePath}`
      : null;
  const [iconRevealKey, setIconRevealKey] = useState<string | null>(null);
  if (iconGrid && revealKey !== null && revealKey !== iconRevealKey) {
    setIconRevealKey(revealKey);
    const revealFolder = parentOf(activePath!);
    if (revealFolder !== iconFolder) changeIconFolder(revealFolder);
  }
  // The icon view's folder went away: its parent's listing no longer holds
  // it (a parent not listed yet decides nothing).
  const iconParent = iconFolder ? listings.get(folderOf(iconFolder)) : null;
  const iconListing = iconGrid ? listings.get(iconFolder) : undefined;
  if (
    iconGrid &&
    iconParent &&
    !iconParent.entries.some((e) => e.is_dir && e.path === iconFolder)
  ) {
    changeIconFolder("");
  }

  const startNewFolder = useCallback(
    (parentPath: string) => {
      if (!gate()) return;
      if (iconGrid) {
        changeIconFolder(parentPath);
        setIconCreatingFolder(true);
        return;
      }
      treeApiRef.current?.create({
        type: "internal",
        parentId: parentPath ? `dir:${parentPath}` : null,
      });
    },
    [gate, iconGrid, changeIconFolder],
  );

  const headerlessFileRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(
    forwardedRef,
    (): ExplorerHandle => ({
      createFile: () => {
        openNewFileDialog(targetFolder);
      },
      createFolder: () => startNewFolder(targetFolder),
      pickFiles: () => {
        if (!gate()) return;
        headerlessFileRef.current?.click();
      },
    }),
    [gate, openNewFileDialog, startNewFolder, targetFolder],
  );

  // A move offers the folders listed so far and those the file-link search
  // found across the workspace.
  const availableFolders = useMemo(
    () => extractFolders([...files, ...searchedFolders(queryClient)]),
    [files, queryClient],
  );
  const rowContext = useMemo<ExplorerRowContextValue>(
    () => ({
      activePath,
      openPaths,
      onOpen,
      onShareFile: setShareFileTarget,
      onDropFiles: startUpload,
      onNewFileIn: openNewFileDialog,
      onNewSkill: openNewSkillDialog,
      clearPending,
      isMobile,
      availableFolders,
      folderColors,
      pinnedPaths,
      queryClient,
      recentUploads,
      dismissRecentUpload,
    }),
    [
      activePath,
      openPaths,
      onOpen,
      startUpload,
      openNewFileDialog,
      openNewSkillDialog,
      clearPending,
      isMobile,
      availableFolders,
      folderColors,
      pinnedPaths,
      queryClient,
      recentUploads,
      dismissRecentUpload,
    ],
  );

  return (
    <div
      className={cn(
        "relative flex h-full flex-col overflow-hidden",
        !iconGrid && "bg-[var(--color-surface)]",
        !headerless && "border-e border-[var(--color-border)]",
      )}
    >
      {!headerless && (
        <div className="flex h-9 items-center justify-between border-b border-[var(--color-border)] px-3">
          <div className="flex items-center gap-1.5">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="flex h-5 w-5 items-center justify-center rounded-md text-[var(--color-text-dim)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
                aria-label={t("filesHideSidebar")}
                title={t("filesHideSidebar")}
              >
                <PanelLeftClose className="h-3.5 w-3.5" />
              </button>
            )}
            <span className="text-caption font-medium uppercase tracking-wider text-[var(--color-text-dim)]">
              {t("files")}
            </span>
          </div>
          <ExplorerHeaderButtons
            onNewFile={() => openNewFileDialog(targetFolder)}
            onNewFolder={() => startNewFolder(targetFolder)}
            onUpload={(f) => startUpload(f, targetFolder)}
          />
        </div>
      )}

      {headerless && (
        <input
          ref={headerlessFileRef}
          data-testid="explorer-file-input"
          type="file"
          multiple
          hidden
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            if (picked.length) startUpload(picked, targetFolder);
            if (e.target) e.target.value = "";
          }}
        />
      )}

      <ContextMenu.Root>
        <ContextMenu.Trigger asChild>
          <div
            ref={listRef}
            className={cn(
              "relative flex-1 overflow-hidden",
              rootDropActive &&
                "bg-[var(--color-accent)]/5 ring-1 ring-inset ring-[var(--color-accent)]",
            )}
            onDragOver={(e) => {
              if (hasNativeFiles(e)) {
                e.preventDefault();
                e.dataTransfer.dropEffect = "copy";
                if (!rootDropActive) setRootDropActive(true);
              }
            }}
            onDragEnter={(e) => {
              if (hasNativeFiles(e)) setRootDropActive(true);
            }}
            onDragLeave={(e) => {
              const next = e.relatedTarget as Node | null;
              if (!next || !e.currentTarget.contains(next)) {
                setRootDropActive(false);
              }
            }}
            onDrop={async (e) => {
              setRootDropActive(false);
              if (hasNativeFiles(e)) {
                e.preventDefault();
                const dropped = await collectDroppedFiles(e.dataTransfer);
                startUpload(dropped, targetFolder);
              }
            }}
          >
            {rootDropActive && (
              <div className="pointer-events-none absolute inset-2 z-20 flex items-center justify-center rounded-xl border-2 border-dashed border-[var(--color-accent)] bg-[var(--color-accent)]/5">
                <span className="rounded-md bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-accent)]">
                  {t("filesDropToAdd")}
                </span>
              </div>
            )}
            {filesWarming && enabled && treeData.length > 0 && (
              <WorkspaceStarting
                variant="banner"
                stalled={warmingStalled}
                cause={warmingCause(filesFailure)}
              />
            )}
            {filesUnreachable && enabled && (
              <div className="pointer-events-none absolute inset-x-0 top-1 z-10 flex justify-center">
                <span
                  role="status"
                  className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/90 px-2.5 py-0.5 text-caption text-amber-600 shadow-sm backdrop-blur"
                >
                  {t("filesUnreachable")}
                </span>
              </div>
            )}
            {iconGrid && (
              <ExplorerIconView
                nodes={treeData}
                folder={iconFolder}
                onFolderChange={changeIconFolder}
                activePath={activePath}
                openPaths={openPaths}
                onOpen={onOpen}
                creatingFolder={iconCreatingFolder}
                onCreateFolder={(name) => {
                  setIconCreatingFolder(false);
                  if (name)
                    void createEntry(joinPath(iconFolder, name), "internal");
                }}
                onCancelCreateFolder={() => setIconCreatingFolder(false)}
                renamingPath={iconRenaming}
                onStartRename={setIconRenaming}
                onRename={(path, name) => {
                  setIconRenaming(null);
                  void renameEntry(
                    path,
                    path.slice(path.lastIndexOf("/") + 1),
                    name,
                  );
                }}
                onCancelRename={() => setIconRenaming(null)}
                onDelete={(entry) => void deleteNodes([entry])}
                onNewFolderIn={startNewFolder}
                onMoveEntry={(from, toFolder) =>
                  void moveEntry(
                    from,
                    toFolder,
                    from.slice(from.lastIndexOf("/") + 1),
                  )
                }
                onDropFiles={startUpload}
                onShareFile={setShareFileTarget}
                onNewFileIn={openNewFileDialog}
                onNewSkill={openNewSkillDialog}
                isMobile={isMobile}
                availableFolders={availableFolders}
                folderColors={folderColors}
                pinnedPaths={pinnedPaths}
                queryClient={queryClient}
              />
            )}
            {iconGrid && iconListing?.truncated && (
              <div
                className="px-3 py-1.5 text-[12px] text-[var(--color-text-dim)] select-none"
                data-testid="explorer-status-more"
              >
                {t("filesMoreNotShown", {
                  count: new Intl.NumberFormat(locale()).format(
                    iconListing.total - iconListing.entries.length,
                  ),
                })}
              </div>
            )}
            {!iconGrid && size.height > 0 && (
              <ExplorerRowProvider value={rowContext}>
                <Tree<ArbNode>
                  ref={treeApiRef}
                  className="ui-follow-dir"
                  data={treeData}
                  openByDefault={false}
                  width={size.width}
                  height={size.height}
                  rowHeight={ROW_HEIGHT}
                  indent={INDENT}
                  paddingTop={4}
                  paddingBottom={4}
                  onCreate={onCreate}
                  onRename={onRename}
                  onDelete={onDelete}
                  onMove={onMove}
                  onToggle={onToggle}
                  disableMultiSelection={false}
                  disableEdit={isFixedNode}
                  disableDrag={isFixedNode}
                  disableDrop={dropRefused}
                  dndManager={dndManager}
                >
                  {ExplorerTreeRow}
                </Tree>
              </ExplorerRowProvider>
            )}
            {treeData.length === 0 && !pending && (
              <div className="pointer-events-none absolute inset-x-0 top-0">
                {filesWarming && enabled ? (
                  <WorkspaceStarting
                    variant="panel"
                    stalled={warmingStalled}
                    cause={warmingCause(filesFailure)}
                  />
                ) : isLoading && enabled ? (
                  <div
                    className="flex items-center justify-center px-3 py-4"
                    role="status"
                    aria-label={t("filesLoadingFiles")}
                  >
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--color-text-dim)]" />
                  </div>
                ) : (
                  <p className="px-3 py-4 text-center text-[13px] text-[var(--color-text-dim)]">
                    {t("dropFilesHint")}
                  </p>
                )}
              </div>
            )}
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <MenuContent>
            <MenuItem onSelect={() => openNewFileDialog(targetFolder)}>
              {t("filesMenuNewFile")}
            </MenuItem>
            <MenuItem onSelect={() => startNewFolder(targetFolder)}>
              {t("filesMenuNewFolder")}
            </MenuItem>
          </MenuContent>
        </ContextMenu.Portal>
      </ContextMenu.Root>
      <ShareFileDialog
        file={shareFileTarget}
        onOpenChange={(open) => {
          if (!open) setShareFileTarget(null);
        }}
      />
      <NewFileDialog
        parentPath={newFileParent}
        onClose={() => setNewFileParent(null)}
        onCreated={(file) => {
          setNewFileParent(null);
          void invalidate([file.path]);
          onOpen(file);
        }}
      />
      <NewSkillDialog
        open={newSkillOpen}
        files={files}
        onClose={() => setNewSkillOpen(false)}
        onCreated={(file) => {
          setNewSkillOpen(false);
          void invalidate([file.path]);
          onOpen(file);
        }}
      />
      {uploadMutation.conflictDialog}
    </div>
  );
}

function isFixedNode(data: ArbNode): boolean {
  return data.status !== undefined || isFixedEntry(data.path, data.file);
}

// Moves into the skills root itself or into a read-only skill are refused; a
// team skill folder takes drops like any folder. The tree's own root node
// carries no path.
function dropRefused({
  parentNode,
}: {
  parentNode: { data: Partial<ArbNode> } | null;
}): boolean {
  const path = parentNode?.data.path;
  return typeof path === "string" && isFixedEntry(path, parentNode?.data.file);
}

const Explorer = forwardRef<ExplorerHandle, ExplorerProps>(ExplorerInner);
Explorer.displayName = "Explorer";
export default Explorer;
