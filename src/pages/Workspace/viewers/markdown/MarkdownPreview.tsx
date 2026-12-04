import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { isValidElement } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";

import { detectDir } from "@/lib/detectDir";
import { extractNodeText } from "@/lib/extractNodeText";
import { cn } from "@/lib/utils";

import { headingSlug } from "./headingSlug";
import MarkdownCodeBlock from "./MarkdownCodeBlock";
import MarkdownImage from "./MarkdownImage";
import MarkdownLink from "./MarkdownLink";
import MermaidDiagram from "./MermaidDiagram";

type BlockProps = ComponentPropsWithoutRef<"div"> & { children?: ReactNode };

function blockDir(children: ReactNode): "ltr" | "rtl" {
  return detectDir(extractNodeText(children));
}

function heading(level: 1 | 2 | 3 | 4 | 5 | 6, className: string) {
  const Tag = `h${level}` as const;
  return function Heading({ children }: BlockProps) {
    const text = extractNodeText(children);
    return (
      <Tag
        id={headingSlug(text)}
        dir={detectDir(text)}
        className={cn(
          "scroll-mt-4 font-medium text-[var(--color-text)]",
          className,
        )}
      >
        {children}
      </Tag>
    );
  };
}

export default function MarkdownPreview({
  source,
  filePath,
}: {
  source: string;
  filePath: string;
}) {
  return (
    <div className="h-full overflow-auto bg-[var(--color-background)]">
      {}
      <article className="md-preview mx-auto max-w-3xl px-6 py-6 text-lead leading-relaxed text-[var(--color-text)] rtl:text-lead-rtl">
        {/* One ~ is not strikethrough (agent-written "20~25" ranges); ~~ is. */}
        <ReactMarkdown
          remarkPlugins={[[remarkGfm, { singleTilde: false }]]}
          rehypePlugins={[[rehypeHighlight, { plainText: ["mermaid"] }]]}
          components={{
            h1: heading(
              1,
              "mt-6 mb-3 border-b border-[var(--color-border)] pb-1.5 text-2xl first:mt-0",
            ),
            h2: heading(
              2,
              "mt-6 mb-2.5 border-b border-[var(--color-border)] pb-1 text-xl first:mt-0",
            ),
            h3: heading(3, "mt-5 mb-2 text-lg first:mt-0"),
            h4: heading(4, "mt-4 mb-1.5 first:mt-0"),
            h5: heading(5, "mt-3 mb-1 first:mt-0"),
            h6: heading(
              6,
              "mt-3 mb-1 text-xs uppercase tracking-wide text-[var(--color-text-dim)] first:mt-0",
            ),
            p: ({ children }) => (
              <p dir={blockDir(children)} className="my-3 first:mt-0 last:mb-0">
                {children}
              </p>
            ),
            ul: ({ children }) => (
              <ul
                dir={blockDir(children)}
                className="my-3 ms-5 list-disc marker:text-[var(--color-text-dim)] [&>li]:mt-1"
              >
                {children}
              </ul>
            ),
            ol: ({ children }) => (
              <ol
                dir={blockDir(children)}
                className="my-3 ms-5 list-decimal marker:text-[var(--color-text-dim)] [&>li]:mt-1"
              >
                {children}
              </ol>
            ),
            li: ({ children, ...props }) => {
              const isTask =
                "className" in props &&
                typeof props.className === "string" &&
                props.className.includes("task-list-item");
              return (
                <li className={cn(isTask && "list-none ps-0")}>{children}</li>
              );
            },
            input: ({ type, checked }) =>
              type === "checkbox" ? (
                <input
                  type="checkbox"
                  checked={!!checked}
                  readOnly
                  disabled
                  className="me-2 align-middle accent-[var(--color-accent)]"
                />
              ) : null,
            blockquote: ({ children }) => (
              <blockquote
                dir={blockDir(children)}
                className="my-3 border-s-2 border-[var(--color-accent)]/50 ps-3 text-[var(--color-text-dim)]"
              >
                {children}
              </blockquote>
            ),
            hr: () => <hr className="my-6 border-[var(--color-border)]" />,
            table: ({ children }) => (
              <div className="my-4 overflow-x-auto rounded-lg border border-[var(--color-border)]">
                <table className="w-full border-collapse text-sm">
                  {children}
                </table>
              </div>
            ),
            th: ({ children }) => (
              <th className="border-b border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-1.5 text-start font-medium">
                {children}
              </th>
            ),
            td: ({ children }) => (
              <td className="border-b border-[var(--color-border)] px-3 py-1.5 text-start">
                {children}
              </td>
            ),
            a: ({ href, children }) => (
              <MarkdownLink href={href ?? ""} fromPath={filePath}>
                {children}
              </MarkdownLink>
            ),
            img: ({ src, alt, title }) => (
              <MarkdownImage
                src={typeof src === "string" ? src : ""}
                alt={alt ?? ""}
                title={title}
                fromPath={filePath}
              />
            ),
            pre: ({ children }) => {
              const codeEl = Array.isArray(children) ? children[0] : children;
              const className = isValidElement<{ className?: string }>(codeEl)
                ? (codeEl.props.className ?? "")
                : "";
              const language = /language-([\w-]+)/.exec(className)?.[1] ?? null;
              const code = extractNodeText(children);
              if (language === "mermaid")
                return <MermaidDiagram key={code} code={code} />;
              return (
                <MarkdownCodeBlock language={language} code={code}>
                  {children}
                </MarkdownCodeBlock>
              );
            },
          }}
        >
          {source}
        </ReactMarkdown>
      </article>
    </div>
  );
}
