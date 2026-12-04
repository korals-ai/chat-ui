import { Children, isValidElement, type ReactNode } from "react";

import { extractNodeText } from "@/lib/extractNodeText";
import { parseCellNumber, parseCellValue } from "@/lib/signedNumbers";

export const PAGE_SIZE = 10;
export const PAGE_SIZE_LARGE = 25;
export const ROW_HEIGHT = 32;
export const HEADER_HEIGHT = 36;

export type TableCell = {
  text: string;
  num: number | null;
  content: ReactNode;
};
export type TableModel = { header: string[]; rows: TableCell[][] };

type HastProps = { node?: { tagName?: string }; children?: ReactNode };

function tagOf(el: ReactNode): string | undefined {
  return isValidElement<HastProps>(el) ? el.props.node?.tagName : undefined;
}

function collectRows(children: ReactNode, out: ReactNode[][]): void {
  Children.forEach(children, (child) => {
    if (!isValidElement<HastProps>(child)) return;
    if (tagOf(child) === "tr") {
      out.push(
        Children.toArray(child.props.children).filter((c) => {
          const tag = tagOf(c);
          return tag === "th" || tag === "td";
        }),
      );
    } else collectRows(child.props.children, out);
  });
}

export function cellOf(text: string, content: ReactNode = text): TableCell {
  return { text, num: parseCellValue(text), content };
}

export function tableModelFromChildren(children: ReactNode): TableModel {
  const rows: ReactNode[][] = [];
  collectRows(children, rows);
  const [head = [], ...body] = rows;
  return {
    header: head.map((c) => extractNodeText(c)),
    rows: body.map((cells) =>
      cells.map((c) =>
        cellOf(
          extractNodeText(c),
          isValidElement<HastProps>(c) ? c.props.children : null,
        ),
      ),
    ),
  };
}

export function compareCells(a: TableCell, b: TableCell): number {
  if (a.num !== null && b.num !== null) return a.num - b.num;
  if (a.num !== null) return -1;
  if (b.num !== null) return 1;
  if (!a.text || !b.text) return a.text ? -1 : b.text ? 1 : 0;
  return a.text.localeCompare(b.text, undefined, { numeric: true });
}

export function isNumericColumn(rows: TableCell[][], col: number): boolean {
  const cells = rows.map((r) => r[col]).filter((c) => c && c.text.trim());
  return cells.length > 0 && cells.every((c) => c!.num !== null);
}

const INDEX_HEADERS = /^(#|№|no\.?|row|idx|ردیف|شماره)$/iu;

// A row index (a "#" column, or one that simply counts its rows) is a
// label, never a series.
export function isIndexColumn(
  header: string,
  rows: TableCell[][],
  col: number,
): boolean {
  if (INDEX_HEADERS.test(header.trim())) return true;
  return rows.length > 0 && rows.every((r, i) => r[col]?.num === i + 1);
}

export function hasSignedValues(rows: TableCell[][], col: number): boolean {
  return rows.some((r) => r[col] && parseCellNumber(r[col].text)?.explicit);
}

export function pageCount(rowCount: number, pageSize = PAGE_SIZE): number {
  return rowCount > pageSize ? Math.ceil(rowCount / pageSize) : 1;
}

type PageItem = number | "gap";

export function pageList(current: number, total: number): PageItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  const keep = new Set([0, total - 1, current - 1, current, current + 1]);
  const items: PageItem[] = [];
  for (let i = 0; i < total; i++) {
    if (keep.has(i)) items.push(i);
    else if (items[items.length - 1] !== "gap") items.push("gap");
  }
  return items;
}
