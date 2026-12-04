import type { TableModel } from "@/lib/chatTable";

export const COLUMN_MIN_WIDTH = 48;
export const COLUMN_MAX_WIDTH = 280;
const CELL_PADDING = 26;
const HEADER_EXTRA = 22;
const ESTIMATED_CHAR_WIDTH = 7.5;

type MeasureText = (text: string, header: boolean) => number;

// Each column is as wide as its widest header or cell (every row, not only
// the page on screen, so paging never reflows it), kept between a floor and
// a ceiling; text wider than the ceiling wraps.
export function contentWidths(
  model: TableModel,
  measure: MeasureText,
): number[] {
  return model.header.map((name, col) => {
    let widest = measure(name, true) + HEADER_EXTRA;
    for (const row of model.rows) {
      const text = row[col]?.text;
      if (text) widest = Math.max(widest, measure(text, false));
    }
    const width = Math.ceil(widest + CELL_PADDING);
    return Math.min(COLUMN_MAX_WIDTH, Math.max(COLUMN_MIN_WIDTH, width));
  });
}

function canvasMeasure(fontFamily: string, fontSize: number): MeasureText {
  let context: CanvasRenderingContext2D | null = null;
  try {
    context = document.createElement("canvas").getContext("2d") ?? null;
  } catch {
    context = null;
  }
  if (!context) return (text) => text.length * ESTIMATED_CHAR_WIDTH;
  const ctx = context;
  return (text, header) => {
    ctx.font = `${header ? 600 : 400} ${fontSize}px ${fontFamily}`;
    return ctx.measureText(text).width;
  };
}

// The grid's own font: the body family at the grid's 13px.
export function bodyMeasure(): MeasureText {
  const family =
    typeof document === "undefined"
      ? "sans-serif"
      : getComputedStyle(document.body).fontFamily || "sans-serif";
  return canvasMeasure(family, 13);
}
