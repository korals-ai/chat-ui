// While a reply streams, the chat re-renders its markdown part every reveal
// frame, and react-markdown parses the whole text each time: about 13 ms at
// 4 KB and 90 ms at 16 KB in plain node, most of a frame's budget. This remark
// plugin keeps one parse per component instance and, on the next frame,
// reparses only from the last top-level block that may still change, reusing
// the earlier blocks' mdast nodes as they were.
//
// A block is reused only when nothing appended later can change it:
// - the text before the reparse point is unchanged;
// - the reparse point starts a line, after a blank line, and that line was
//   already complete in the previous text (so a "2" that becomes "2. b" and
//   continues an ordered list above it is never cut off);
// - the text holds no "]:" at all: a link reference or footnote definition
//   (anywhere, in a list item or quote too) reaches back into earlier
//   blocks. The check over-triggers on purpose (code such as "a[i]:" also
//   takes the whole parse), it never misses a definition.
// The result equals a whole parse, positions included
// (tests/incrementalMarkdownParse.test.ts checks every prefix of a corpus).

type Point = { line: number; column: number; offset?: number };
type MdNode = {
  type: string;
  children?: MdNode[];
  position?: { start: Point; end: Point };
};
type MdRoot = MdNode & { type: "root"; children: MdNode[] };
type Parse = (doc: string, file: unknown) => MdRoot;

// Every link reference definition ("[x]: url") and footnote definition
// ("[^1]: text") has "]:" right after its label, wherever it sits.
const MAY_DEFINE = "]:";

// Only whitespace with at least one blank line in it.
const BLANK_LINE_GAP = /^[ \t]*\n[ \t]*\n[ \t\n]*$/;

/** What the last parse did, for tests: the characters actually parsed. */
export type IncrementalParseStats = { parsedChars: number; keptTree: boolean };

function shift(node: MdNode, lines: number, offset: number): void {
  const p = node.position;
  if (p) {
    p.start.line += lines;
    p.end.line += lines;
    if (p.start.offset !== undefined) p.start.offset += offset;
    if (p.end.offset !== undefined) p.end.offset += offset;
  }
  if (node.children) for (const c of node.children) shift(c, lines, offset);
}

// The index of the first block to reparse, and its offset; null when no
// earlier block can be reused.
function reparseFrom(
  prevDoc: string,
  prev: MdNode[],
  doc: string,
): { index: number; offset: number; line: number } | null {
  for (let k = prev.length - 1; k >= 1; k--) {
    const start = prev[k]?.position?.start;
    const before = prev[k - 1]?.position?.end;
    if (start?.offset === undefined || before?.offset === undefined) continue;
    if (start.column !== 1) continue;
    const s = start.offset;
    if (s >= doc.length) continue;
    // The block's first line was whole in the previous text.
    if (prevDoc.indexOf("\n", s) < 0) continue;
    if (!BLANK_LINE_GAP.test(prevDoc.slice(before.offset, s))) continue;
    if (doc.slice(0, s) !== prevDoc.slice(0, s)) continue;
    return { index: k, offset: s, line: start.line };
  }
  return null;
}

/**
 * A remark plugin factory: each call returns a plugin with its own cache, so
 * give each rendered message part its own (a useMemo in the component).
 */
export function createIncrementalParse(stats?: IncrementalParseStats) {
  // The last text, and its tree once the text has changed at least once: a
  // part rendered whole (history) keeps no tree, only a streaming one does.
  let prev: { doc: string; root: MdRoot | null } | null = null;
  // `this` is the unified processor; its parser is remark-parse's.
  return function remarkIncrementalParse(this: { parser?: unknown }) {
    const whole = this.parser as Parse | undefined;
    if (!whole)
      throw new Error("remarkIncrementalParse runs after remark-parse");
    this.parser = (doc: string, file: unknown): MdRoot => {
      let root: MdRoot;
      const kept = prev?.root;
      const from =
        prev && kept && prev.doc !== doc && !doc.includes(MAY_DEFINE)
          ? reparseFrom(prev.doc, kept.children, doc)
          : null;
      if (kept && from) {
        const tail = whole(doc.slice(from.offset), file);
        for (const c of tail.children) shift(c, from.line - 1, from.offset);
        root = {
          type: "root",
          children: [...kept.children.slice(0, from.index), ...tail.children],
          position: {
            start: { line: 1, column: 1, offset: 0 },
            end: {
              line: (tail.position?.end.line ?? 1) + from.line - 1,
              column: tail.position?.end.column ?? 1,
              offset: (tail.position?.end.offset ?? 0) + from.offset,
            },
          },
        };
        if (stats) stats.parsedChars = doc.length - from.offset;
      } else if (kept && prev?.doc === doc) {
        root = kept;
        if (stats) stats.parsedChars = 0;
      } else {
        root = whole(doc, file);
        if (stats) stats.parsedChars = doc.length;
      }
      const changed = prev !== null && (prev.root !== null || prev.doc !== doc);
      prev = { doc, root: changed ? root : null };
      if (stats) stats.keptTree = changed;
      return root;
    };
  };
}
