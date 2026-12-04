import {
  findSignedNumbers,
  type NumberSign,
  parseCellNumber,
} from "@/lib/signedNumbers";

type HastText = { type: "text"; value: string };
type HastElement = {
  type: "element";
  tagName: string;
  properties: Record<string, unknown>;
  children: HastNode[];
};
type HastNode = HastText | HastElement | { type: string };
type HastParent = { children: HastNode[] };

const SKIPPED_TAGS = new Set(["code", "pre", "a", "kbd", "samp", "svg"]);

const SIGN_CLASS: Record<NumberSign, string[]> = {
  positive: ["text-positive", "tabular-nums"],
  negative: ["text-negative", "tabular-nums"],
  zero: ["tabular-nums"],
};

function isElement(node: HastNode): node is HastElement {
  return node.type === "element";
}

function isText(node: HastNode): node is HastText {
  return node.type === "text";
}

function signedSpan(sign: NumberSign, children: HastNode[]): HastElement {
  return {
    type: "element",
    tagName: "span",
    properties: {
      dir: "ltr",
      dataSign: sign,
      className: SIGN_CLASS[sign],
    },
    children,
  };
}

function textOf(node: HastNode): string {
  if (isText(node)) return node.value;
  if (isElement(node)) return node.children.map(textOf).join("");
  return "";
}

function splitText(node: HastText): HastNode[] {
  const matches = findSignedNumbers(node.value);
  if (matches.length === 0) return [node];
  const out: HastNode[] = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start > cursor) {
      out.push({ type: "text", value: node.value.slice(cursor, m.start) });
    }
    out.push(
      signedSpan(m.sign, [
        { type: "text", value: node.value.slice(m.start, m.end) },
      ]),
    );
    cursor = m.end;
  }
  if (cursor < node.value.length) {
    out.push({ type: "text", value: node.value.slice(cursor) });
  }
  return out;
}

function rowsOf(table: HastElement): HastElement[] {
  const rows: HastElement[] = [];
  for (const child of table.children) {
    if (!isElement(child)) continue;
    if (child.tagName === "tr") rows.push(child);
    else rows.push(...rowsOf(child));
  }
  return rows;
}

function dataCellsOf(row: HastElement): HastElement[] {
  return row.children.filter(
    (c): c is HastElement => isElement(c) && c.tagName === "td",
  );
}

function colorSignedColumns(table: HastElement): Set<HastElement> {
  const columns: HastElement[][] = [];
  for (const row of rowsOf(table)) {
    dataCellsOf(row).forEach((cell, i) => {
      (columns[i] ??= []).push(cell);
    });
  }
  const colored = new Set<HastElement>();
  for (const cells of columns) {
    const parsed = cells.map((cell) => ({
      cell,
      number: parseCellNumber(textOf(cell)),
    }));
    if (!parsed.some((p) => p.number?.explicit)) continue;
    for (const { cell, number } of parsed) {
      if (!number) continue;
      cell.children = [signedSpan(number.sign, cell.children)];
      colored.add(cell);
    }
  }
  return colored;
}

function walk(parent: HastParent, done: Set<HastElement>): void {
  parent.children = parent.children.flatMap((child) => {
    if (isText(child)) return splitText(child);
    if (!isElement(child) || SKIPPED_TAGS.has(child.tagName)) return [child];
    if (done.has(child)) return [child];
    if (child.tagName === "table") {
      for (const cell of colorSignedColumns(child)) done.add(cell);
    }
    walk(child, done);
    return [child];
  });
}

export function rehypeSignedNumbers() {
  return (tree: HastParent) => walk(tree, new Set());
}
