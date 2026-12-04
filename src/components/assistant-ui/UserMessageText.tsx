import { type ReactNode } from "react";

import { FileMentionLink } from "@/components/assistant-ui/FileMentionLink";
import { parseAttachmentRefs } from "@/lib/attachmentRefs";
import { basenameOf } from "@/lib/chatInsert";
import { isImagePath } from "@/lib/fileOps";
import { ImageGallery } from "@/components/assistant-ui/ImageGallery";
import { Folder } from "lucide-react";

export function UserMessageText({ text }: { text: string }) {
  const refs = parseAttachmentRefs(text);
  if (refs.length === 0) {
    return <span className="whitespace-pre-wrap">{text}</span>;
  }

  const nodes: ReactNode[] = [];
  let cursor = 0;
  refs.forEach((ref, i) => {
    if (ref.start > cursor) {
      nodes.push(
        <span key={`t${i}`} className="whitespace-pre-wrap">
          {text.slice(cursor, ref.start)}
        </span>,
      );
    }
    if (ref.isDir) {
      nodes.push(
        <span
          key={`r${i}`}
          title={ref.path}
          className="mx-0.5 inline-flex items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] px-1 py-px align-baseline font-mono text-[0.85em] text-[var(--color-text-muted)]"
        >
          <Folder className="h-3 w-3 shrink-0" />
          <span className="truncate">{ref.path}/</span>
        </span>,
      );
    } else if (isImagePath(ref.path)) {
      nodes.push(
        <ImageGallery
          key={`r${i}`}
          images={[{ path: ref.path, name: basenameOf(ref.path) }]}
        />,
      );
    } else {
      nodes.push(<FileMentionLink key={`r${i}`} path={ref.path} />);
    }
    cursor = ref.end;
  });
  if (cursor < text.length) {
    nodes.push(
      <span key="tail" className="whitespace-pre-wrap">
        {text.slice(cursor)}
      </span>,
    );
  }
  return <>{nodes}</>;
}
