import type React from "react";

import { cn } from "@/lib/utils";

import {
  selectionBounds,
  type CellStyle,
  type Pos,
  type Selection,
  type SheetGrid,
} from "./model";

function colLabel(idx: number): string {
  let s = "";
  for (let n = idx + 1; n > 0; n = Math.floor((n - 1) / 26))
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

function cellCss(style: CellStyle): React.CSSProperties {
  const edge = "1px solid var(--color-text)";
  return {
    backgroundColor: style.bg,
    color: style.color,
    fontWeight: style.bold ? 600 : undefined,
    fontStyle: style.italic ? "italic" : undefined,
    borderTop: style.borders.top ? edge : undefined,
    borderRight: style.borders.right ? edge : undefined,
    borderBottom: style.borders.bottom ? edge : undefined,
    borderLeft: style.borders.left ? edge : undefined,
  };
}

const activeHeaderStyle: React.CSSProperties = {
  backgroundColor:
    "color-mix(in srgb, var(--color-primary, #3b82f6) 18%, var(--color-surface))",
  boxShadow: "inset 0 -2px 0 0 var(--color-primary, #3b82f6)",
};

type Props = {
  grid: SheetGrid;
  selection: Selection | null;
  editing: Pos | null;
  editValue: string;
  onSelect: (pos: Pos, extend: boolean) => void;
  onEdit: (pos: Pos) => void;
  onEditValue: (value: string) => void;
  onEditKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onEditBlur: () => void;
};

export default function SheetTable({
  grid,
  selection,
  editing,
  editValue,
  onSelect,
  onEdit,
  onEditValue,
  onEditKeyDown,
  onEditBlur,
}: Props) {
  const bounds = selection ? selectionBounds(selection) : null;
  const isSelected = (r: number, c: number) =>
    !!bounds &&
    r >= bounds.top &&
    r <= bounds.bottom &&
    c >= bounds.left &&
    c <= bounds.right;

  return (
    <div className="flex-1 overflow-auto">
      <table
        className="border-collapse text-xs leading-tight"
        style={{ tableLayout: "fixed", minWidth: "100%" }}
      >
        <colgroup>
          <col className="w-10" />
          {grid.colWidths.map((w, j) => (
            <col key={j} style={{ width: w }} />
          ))}
        </colgroup>
        <thead className="sticky top-0 z-20">
          <tr>
            <th className="sticky start-0 z-30 select-none border border-[var(--color-border)] bg-[var(--color-surface)] px-1 py-px text-center text-[var(--color-text-dim)]" />
            {Array.from({ length: grid.maxCols }, (_, j) => {
              const active = !!bounds && j >= bounds.left && j <= bounds.right;
              return (
                <th
                  key={j}
                  style={active ? activeHeaderStyle : undefined}
                  className={cn(
                    "select-none overflow-hidden text-ellipsis whitespace-nowrap border border-[var(--color-border)] px-1 py-px text-center font-normal text-[var(--color-text-dim)]",
                    active
                      ? "font-medium text-[var(--color-text)]"
                      : "bg-[var(--color-surface)]",
                  )}
                >
                  {colLabel(j)}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {grid.rows.map((row, r) => {
            const rowActive = !!bounds && r >= bounds.top && r <= bounds.bottom;
            return (
              <tr key={r}>
                <td
                  style={rowActive ? activeHeaderStyle : undefined}
                  className={cn(
                    "sticky start-0 z-10 select-none border border-[var(--color-border)] px-1 py-px text-center text-[var(--color-text-dim)]",
                    rowActive
                      ? "font-medium text-[var(--color-text)]"
                      : "bg-[var(--color-surface)]",
                  )}
                >
                  {r + 1}
                </td>
                {Array.from({ length: grid.maxCols }, (_, c) => {
                  const cell = row[c];
                  const editingHere = editing?.row === r && editing?.col === c;
                  const selected = isSelected(r, c);
                  const isFocus =
                    selection?.focus.row === r && selection?.focus.col === c;
                  const wrap = cell?.style.wrap ?? false;
                  return (
                    <td
                      key={c}
                      className={cn(
                        "border border-[var(--color-border)] p-0",
                        selected && "outline outline-1 -outline-offset-1",
                        selected && "outline-[var(--color-primary,#3b82f6)]",
                      )}
                    >
                      {editingHere ? (
                        <input
                          autoFocus
                          type="text"
                          value={editValue}
                          onChange={(e) => onEditValue(e.target.value)}
                          onBlur={onEditBlur}
                          onKeyDown={onEditKeyDown}
                          className="w-full bg-[var(--color-input-bg)] px-1 py-px outline-none ring-1 ring-inset ring-blue-500"
                        />
                      ) : (
                        <div
                          role="button"
                          tabIndex={
                            isFocus || (!selection && r === 0 && c === 0)
                              ? 0
                              : -1
                          }
                          onMouseDown={(e) =>
                            onSelect({ row: r, col: c }, e.shiftKey)
                          }
                          onDoubleClick={() => onEdit({ row: r, col: c })}
                          onKeyDown={(e) => {
                            if (e.key !== "Enter" && e.key !== "F2") return;
                            e.preventDefault();
                            onEdit({ row: r, col: c });
                          }}
                          style={cellCss(cell?.style ?? defaultStyle)}
                          className={cn(
                            "cursor-cell px-1 py-px hover:bg-[var(--color-hover)]",
                            wrap
                              ? "whitespace-normal break-words"
                              : "overflow-hidden text-ellipsis whitespace-nowrap",
                            isFocus && "ring-1 ring-inset ring-blue-500",
                          )}
                        >
                          {cell?.text ?? ""}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const defaultStyle: CellStyle = {
  bold: false,
  italic: false,
  borders: { top: false, right: false, bottom: false, left: false },
  wrap: false,
};
