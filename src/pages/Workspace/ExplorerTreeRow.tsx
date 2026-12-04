import {
  createContext,
  useContext,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Loader2 } from "lucide-react";
import type { NodeRendererProps } from "react-arborist";

import { locale, t } from "@/i18n";

import { NodeRow, type NodeRowProps } from "./ExplorerNodeRow";
import { INDENT, type ArbNode, type StatusRow } from "./explorerTree";

// What every tree row reads from the Files panel: the row props shared by
// all rows, and the recent-upload marks each row looks itself up in.
export type ExplorerRowContextValue = Omit<
  NodeRowProps,
  | "node"
  | "style"
  | "tree"
  | "dragHandle"
  | "isRecentUpload"
  | "onDismissUpload"
> & {
  recentUploads: ReadonlySet<string>;
  dismissRecentUpload: (path: string) => void;
};

const ExplorerRowContext = createContext<ExplorerRowContextValue | null>(null);

export function ExplorerRowProvider({
  value,
  children,
}: {
  value: ExplorerRowContextValue;
  children: ReactNode;
}) {
  return (
    <ExplorerRowContext.Provider value={value}>
      {children}
    </ExplorerRowContext.Provider>
  );
}

// One component for the tree's whole life: a renderer rebuilt when the open
// file changes is a new component type, so react-arborist remounts every row
// and a rename in progress loses its input.
export function ExplorerTreeRow({
  node,
  style,
  tree,
  dragHandle,
}: NodeRendererProps<ArbNode>) {
  const row = useContext(ExplorerRowContext);
  if (row === null)
    throw new Error("ExplorerTreeRow rendered outside Explorer");
  if (node.data.status)
    return (
      <FolderStatusRow
        status={node.data.status}
        style={style}
        indent={node.level * INDENT + 6}
      />
    );
  const { recentUploads, dismissRecentUpload, ...shared } = row;
  const path = node.data.path;
  return (
    <NodeRow
      node={node}
      style={style}
      tree={tree}
      dragHandle={dragHandle}
      {...shared}
      isRecentUpload={recentUploads.has(path)}
      onDismissUpload={() => dismissRecentUpload(path)}
    />
  );
}

// A folder's note in the tree: still loading, or how many entries its
// listing left out (the workspace lists at most 1000 per folder).
function FolderStatusRow({
  status,
  style,
  indent,
}: {
  status: StatusRow;
  style: CSSProperties;
  indent: number;
}) {
  return (
    <div
      style={{ ...style, paddingLeft: undefined, paddingInlineStart: indent }}
      className="flex h-full items-center gap-1.5 pe-1.5 text-[12px] text-[var(--color-text-dim)] select-none"
      data-testid={`explorer-status-${status.kind}`}
      role={status.kind === "loading" ? "status" : undefined}
    >
      {status.kind === "loading" ? (
        <>
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
          {t("filesFolderLoading")}
        </>
      ) : (
        t("filesMoreNotShown", {
          count: new Intl.NumberFormat(locale()).format(status.count),
        })
      )}
    </div>
  );
}
