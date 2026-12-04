export type Pos = { row: number; col: number };

export type Selection = { anchor: Pos; focus: Pos };

export function selectionBounds(sel: Selection): {
  top: number;
  left: number;
  bottom: number;
  right: number;
} {
  return {
    top: Math.min(sel.anchor.row, sel.focus.row),
    bottom: Math.max(sel.anchor.row, sel.focus.row),
    left: Math.min(sel.anchor.col, sel.focus.col),
    right: Math.max(sel.anchor.col, sel.focus.col),
  };
}

type CellBorders = {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
};

export type CellStyle = {
  bg?: string;
  color?: string;
  bold: boolean;
  italic: boolean;
  borders: CellBorders;
  numFmt?: string;
  wrap: boolean;
};

type GridCell = {
  text: string;
  style: CellStyle;
};

export type SheetGrid = {
  name: string;
  rows: GridCell[][];
  maxCols: number;
  colWidths: number[];
};

const NO_BORDERS: CellBorders = {
  top: false,
  right: false,
  bottom: false,
  left: false,
};

const PLAIN_STYLE: CellStyle = {
  bold: false,
  italic: false,
  borders: NO_BORDERS,
  wrap: false,
};

const DEFAULT_COL_WIDTH_PX = 64;

export function valuesToGrid(
  name: string,
  rows: (string | number | boolean | null)[][],
): SheetGrid {
  const maxCols = rows.reduce((m, row) => Math.max(m, row.length), 0);
  return {
    name,
    maxCols,
    colWidths: Array.from({ length: maxCols }, () => DEFAULT_COL_WIDTH_PX),
    rows: rows.map((row) =>
      Array.from({ length: maxCols }, (_, j) => ({
        text: row[j] == null ? "" : String(row[j]),
        style: PLAIN_STYLE,
      })),
    ),
  };
}
