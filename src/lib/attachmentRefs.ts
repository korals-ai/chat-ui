interface AttachmentRefMatch {
  start: number;
  end: number;
  path: string;
  isDir: boolean;
}

const AT_REF = /@"((?:[^"\\]|\\.)*)"/g;

function unescapeRefBody(body: string): string {
  return body.replace(/\\(.)/g, "$1");
}

export function parseAttachmentRefs(text: string): AttachmentRefMatch[] {
  const out: AttachmentRefMatch[] = [];
  for (const m of text.matchAll(AT_REF)) {
    const start = m.index ?? 0;
    const raw = unescapeRefBody(m[1] ?? "");
    const isDir = raw.endsWith("/");
    const path = isDir ? raw.replace(/\/+$/, "") : raw;
    if (!path) continue;
    out.push({ start, end: start + m[0].length, path, isDir });
  }
  return out;
}
