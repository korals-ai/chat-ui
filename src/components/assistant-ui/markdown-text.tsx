// Copied from assistant-ui/assistant-ui packages/ui/src/components/assistant-ui/markdown-text.tsx at @assistant-ui/react@0.14.7
// MarkdownText, CodeHeader, defaultComponents (the element map)
// Changed: no dot.css import; the copy hook is lib/useCopyToClipboard, the copy label is t("copy"), aui-* marker classes dropped.
// Changed: MarkdownTextPrimitive adds rehypeSignedNumbers, defer, and componentsByLanguage (mermaid, dashboard).
// Changed: remark-gfm gets singleTilde: false (one ~ is not strikethrough); preprocess heals a smoothing-cut prefix with remend.
// Changed: text elements (h1-h4, p, blockquote, th, td, li, strong, em) linkify workspace file mentions; blocks get dir from their text.
// Changed: Persian/Arabic-script blocks get the rtl body size, line-height and no tracking (RTL_BODY_TEXT); h5, h6 and sup fall back to the primitive's defaults.
// Changed: a is WorkspaceFileAnchor, img shows workspace images as a gallery tile, table is the interactive grid (lazy).
// Changed: a dashboard fence renders DashboardBlock (falling back to a plain pre), a mermaid fence a MermaidDiagram.
// Changed: each message part parses incrementally (lib/incrementalMarkdownParse), not the whole text every reveal frame.
import {
  type CodeHeaderProps,
  MarkdownTextPrimitive,
  type SyntaxHighlighterProps,
  memoizeMarkdownComponents,
  useIsMarkdownCodeBlock,
} from "@assistant-ui/react-markdown";
import { useMessagePartText } from "@assistant-ui/react";
import { CheckIcon, CopyIcon } from "lucide-react";
import {
  createElement,
  type FC,
  Fragment,
  lazy,
  memo,
  type ComponentPropsWithoutRef,
  type ReactNode,
  Suspense,
  useCallback,
  useMemo,
} from "react";
import type { Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import remend, { type RemendOptions } from "remend";

import {
  FileMentionLink,
  WorkspaceFileAnchor,
} from "@/components/assistant-ui/FileMentionLink";
import { TooltipIconButton } from "@/components/assistant-ui/tooltip-icon-button";
import { useCopyToClipboard } from "@/lib/useCopyToClipboard";
import { useFileMentionIndex } from "@/lib/fileMentionContext";
import {
  type FileIndex,
  findFileMentions,
  resolveFileMention,
} from "@/lib/fileMentions";
import { basenameOf } from "@/lib/chatInsert";
import { workspaceImagePath } from "@/lib/fileOps";
import { ImageGallery } from "@/components/assistant-ui/ImageGallery";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";
import { extractNodeText } from "@/lib/extractNodeText";
import { detectDir } from "@/lib/detectDir";
import { rehypeSignedNumbers } from "@/lib/rehypeSignedNumbers";
import { createIncrementalParse } from "@/lib/incrementalMarkdownParse";
import { tableModelFromChildren } from "@/lib/chatTable";
import { parseDashboardSpec } from "@/lib/dashboardSpec";
import MermaidDiagram from "@/pages/Workspace/viewers/markdown/MermaidDiagram";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const InteractiveTable = lazy(
  () => import("@/components/assistant-ui/InteractiveTable"),
);
const DashboardBlock = lazy(
  () => import("@/components/assistant-ui/DashboardBlock"),
);

function linkifyChildren(children: ReactNode, index: FileIndex): ReactNode {
  if (typeof children === "string") return linkifyText(children, index);
  if (Array.isArray(children)) {
    return children.map((child, i) => (
      <Fragment key={i}>
        {typeof child === "string" ? linkifyText(child, index) : child}
      </Fragment>
    ));
  }
  return children;
}

function linkifyText(text: string, index: FileIndex): ReactNode {
  const mentions = findFileMentions(text, index);
  if (mentions.length === 0) return text;
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const m of mentions) {
    if (m.start > cursor) parts.push(text.slice(cursor, m.start));
    parts.push(<FileMentionLink key={m.start} path={m.path} />);
    cursor = m.end;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
}

// Arabic-script blocks: joined letters take no tracking and a taller line.
const RTL_TEXT = "rtl:leading-[1.85] rtl:tracking-normal";
const RTL_BODY_TEXT = `rtl:text-lead-rtl ${RTL_TEXT}`;

type MdTextProps = {
  className?: string;
  children?: ReactNode;
  node?: unknown;
};

function linkifiedTag(
  tag: string,
  baseClass: string,
  { block = false }: { block?: boolean } = {},
): FC<MdTextProps> {
  return function LinkifiedTag({
    className,
    children,
    node: _node,
    ...props
  }: MdTextProps) {
    const index = useFileMentionIndex();
    const dir = block ? detectDir(extractNodeText(children)) : undefined;
    return createElement(
      tag,
      { className: cn(baseClass, className) || undefined, ...props, dir },
      linkifyChildren(children, index),
    );
  };
}

// A single ~ is not strikethrough: replies write ranges ("20~25"),
// and two in one sentence struck out everything between them. ~~ still is.
const REMARK_GFM = [remarkGfm, { singleTilde: false }] satisfies NonNullable<
  Options["remarkPlugins"]
>[number];
const REHYPE_PLUGINS = [rehypeSignedNumbers] satisfies Options["rehypePlugins"];

// The chat gets each text block whole; while the turn runs, smoothing
// reveals it a few characters per frame, so most frames show a prefix cut
// mid-syntax. remend closes the unterminated `**`, `*`, `` ` ``, `~~` and
// `[text](url` of such a prefix, so the frame shows the formatting instead
// of its markers or a link to a cut address. It runs only on a cut prefix:
// a block shown whole is rendered as written, since remend would also turn
// an unclosed `*args` into emphasis or drop the `[` of "[0, 1)".
// - katex: we render no math, so a closing `$$` would show as text.
// - linkMode text-only: a cut link shows its text; the default is a
//   placeholder `streamdown:` URL meant for streamdown's own renderer.
// - singleTilde: remark-gfm's singleTilde: false above already does it.
const REMEND_OPTIONS: RemendOptions = {
  katex: false,
  linkMode: "text-only",
  singleTilde: false,
};

const MarkdownTextImpl = () => {
  const partLength = useMessagePartText().text.length;
  // One parse cache per message part: each reveal frame reparses only the
  // blocks that can still change.
  const remarkPlugins = useMemo(
    () => [REMARK_GFM, createIncrementalParse()],
    [],
  );
  const healCutPrefix = useCallback(
    (revealed: string): string =>
      revealed.length < partLength
        ? remend(revealed, REMEND_OPTIONS)
        : revealed,
    [partLength],
  );
  return (
    <MarkdownTextPrimitive
      preprocess={healCutPrefix}
      remarkPlugins={remarkPlugins}
      rehypePlugins={REHYPE_PLUGINS}
      className="aui-md"
      defer
      components={defaultComponents}
      componentsByLanguage={componentsByLanguage}
    />
  );
};

export const MarkdownText = memo(MarkdownTextImpl);

const CodeHeader: FC<CodeHeaderProps> = ({ language, code }) => {
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  const onCopy = () => {
    if (!code || isCopied) return;
    void copyToClipboard(code);
  };

  return (
    <div className="mt-2.5 flex items-center justify-between rounded-t-lg border border-border/50 border-b-0 bg-muted/50 px-3 py-1.5 text-xs">
      <span className="font-medium text-muted-foreground lowercase">
        {language}
      </span>
      <TooltipIconButton tooltip={t("copy")} onClick={onCopy}>
        {!isCopied && <CopyIcon />}
        {isCopied && <CheckIcon />}
      </TooltipIconButton>
    </div>
  );
};

// An image the answer embeds from the workspace ("![](charts/q1.png)") shows
// as a gallery tile; a remote image never loads.
function MarkdownWorkspaceImage({ src }: { src?: string | Blob }) {
  const path = typeof src === "string" ? workspaceImagePath(src) : null;
  if (!path) return null;
  return <ImageGallery images={[{ path, name: basenameOf(path) }]} />;
}

function LinkifiedInline({ children }: { children?: ReactNode }) {
  const index = useFileMentionIndex();
  return <>{linkifyChildren(children, index)}</>;
}

function MarkdownTable({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"table">) {
  const dir = detectDir(extractNodeText(children));
  const model = useMemo(() => tableModelFromChildren(children), [children]);
  const plain = (
    <table
      dir={dir}
      className={cn(
        "my-2 w-full border-separate border-spacing-0 overflow-y-auto",
        className,
      )}
      {...props}
    >
      {children}
    </table>
  );
  if (model.rows.length <= 1) return plain;
  return (
    <ErrorBoundary fallback={() => plain}>
      <Suspense fallback={plain}>
        <InteractiveTable model={model} dir={dir} Cell={LinkifiedInline} />
      </Suspense>
    </ErrorBoundary>
  );
}

const PlainCodeBlock: FC<SyntaxHighlighterProps> = ({
  components: { Pre, Code },
  code,
}) => (
  <Pre>
    <Code>{code}</Code>
  </Pre>
);

const MermaidBlock: FC<SyntaxHighlighterProps> = ({ code }) => (
  <MermaidDiagram key={code} code={code} />
);

const DashboardHighlighter: FC<SyntaxHighlighterProps> = (props) => {
  const spec = useMemo(() => parseDashboardSpec(props.code), [props.code]);
  if (!spec) return <PlainCodeBlock {...props} />;
  return (
    <ErrorBoundary fallback={() => <PlainCodeBlock {...props} />}>
      <Suspense fallback={<PlainCodeBlock {...props} />}>
        <DashboardBlock spec={spec} />
      </Suspense>
    </ErrorBoundary>
  );
};

const DashboardHeader: FC<CodeHeaderProps> = (props) =>
  parseDashboardSpec(props.code) ? null : <CodeHeader {...props} />;

// eslint-disable-next-line react-refresh/only-export-components -- test-only export of the fenced-language map
export const componentsByLanguage = {
  mermaid: { SyntaxHighlighter: MermaidBlock },
  dashboard: {
    SyntaxHighlighter: DashboardHighlighter,
    CodeHeader: DashboardHeader,
  },
};

// eslint-disable-next-line react-refresh/only-export-components -- test-only export of the component map, not a Fast Refresh boundary concern
export const defaultComponents = memoizeMarkdownComponents({
  h1: linkifiedTag(
    "h1",
    `mb-2 scroll-m-20 font-bold text-[1.2em] leading-snug first:mt-0 last:mb-0 ${RTL_TEXT}`,
    { block: true },
  ),
  h2: linkifiedTag(
    "h2",
    `mt-3 mb-1.5 scroll-m-20 font-bold text-[1.1em] leading-snug first:mt-0 last:mb-0 ${RTL_TEXT}`,
    { block: true },
  ),
  h3: linkifiedTag(
    "h3",
    `mt-2.5 mb-1 scroll-m-20 font-bold leading-snug first:mt-0 last:mb-0 ${RTL_BODY_TEXT}`,
    { block: true },
  ),
  h4: linkifiedTag(
    "h4",
    `mt-2 mb-1 scroll-m-20 font-medium leading-snug first:mt-0 last:mb-0 ${RTL_BODY_TEXT}`,
    { block: true },
  ),
  p: linkifiedTag(
    "p",
    `my-2.5 leading-normal first:mt-0 last:mb-0 ${RTL_BODY_TEXT}`,
    {
      block: true,
    },
  ),
  a: WorkspaceFileAnchor,
  blockquote: linkifiedTag(
    "blockquote",
    `my-2.5 border-muted-foreground/30 border-s-2 ps-3 text-muted-foreground italic rtl:not-italic ${RTL_BODY_TEXT}`,
    { block: true },
  ),
  ul: ({ className, children, ...props }) => (
    <ul
      dir={detectDir(extractNodeText(children))}
      className={cn(
        "my-2 list-disc marker:text-muted-foreground [&>li]:mt-1 [&>li]:ms-5",
        className,
      )}
      {...props}
    >
      {children}
    </ul>
  ),
  ol: ({ className, children, ...props }) => (
    <ol
      dir={detectDir(extractNodeText(children))}
      className={cn(
        "my-2 list-decimal marker:text-muted-foreground [&>li]:mt-1 [&>li]:ms-5",
        className,
      )}
      {...props}
    >
      {children}
    </ol>
  ),
  hr: ({ className, ...props }) => (
    <hr
      className={cn("my-2 border-muted-foreground/20", className)}
      {...props}
    />
  ),
  table: MarkdownTable,
  th: linkifiedTag(
    "th",
    "border-border border-b px-2.5 py-1.5 text-start font-medium text-[0.92em] text-muted-foreground tabular-nums",
  ),
  td: linkifiedTag(
    "td",
    "border-border/60 border-b px-2.5 py-1.5 text-start tabular-nums",
  ),
  tr: ({ className, ...props }) => (
    <tr
      className={cn("m-0 border-b p-0 first:border-t", className)}
      {...props}
    />
  ),
  li: linkifiedTag("li", `leading-normal ${RTL_BODY_TEXT}`, { block: true }),
  img: MarkdownWorkspaceImage,
  strong: linkifiedTag("strong", ""),
  em: linkifiedTag("em", ""),
  pre: ({ className, ...props }) => (
    <pre
      dir="ltr"
      className={cn(
        "overflow-x-auto rounded-t-none rounded-b-lg border border-border/50 border-t-0 bg-muted/30 p-3 text-sm leading-relaxed",
        className,
      )}
      {...props}
    />
  ),
  code: function Code({ className, children, ...props }) {
    const isCodeBlock = useIsMarkdownCodeBlock();
    const index = useFileMentionIndex();
    const filePath =
      !isCodeBlock && typeof children === "string"
        ? resolveFileMention(children, index)
        : null;
    if (filePath) {
      return <FileMentionLink path={filePath} />;
    }
    return (
      <code
        dir="ltr"
        className={cn(
          !isCodeBlock &&
            "rounded-md border border-border/50 bg-muted/50 px-1.5 py-0.5 font-mono text-[0.85em]",
          className,
        )}
        {...props}
      >
        {children}
      </code>
    );
  },
  CodeHeader,
});
