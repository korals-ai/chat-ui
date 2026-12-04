import { Download } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import InteractiveTable from "@/components/assistant-ui/InteractiveTable";
import MiniChart from "@/components/assistant-ui/MiniChart";
import { cellOf, hasSignedValues, type TableModel } from "@/lib/chatTable";
import type { DashboardSpec, DashboardTable } from "@/lib/dashboardSpec";
import { detectDir } from "@/lib/detectDir";
import { parseCellNumber } from "@/lib/signedNumbers";
import { cn } from "@/lib/utils";
import { intlLocale, t } from "@/i18n";

const SIGN_CLASS = {
  positive: "text-success",
  negative: "text-destructive",
  zero: "",
} as const;

function tableModel(table: DashboardTable): TableModel {
  const rows = table.rows.map((r) =>
    table.columns.map((_, i) => cellOf(r[i] == null ? "" : String(r[i]))),
  );
  table.columns.forEach((_, col) => {
    if (!hasSignedValues(rows, col)) return;
    for (const row of rows) {
      const cell = row[col]!;
      const sign = parseCellNumber(cell.text)?.sign;
      if (!sign) continue;
      cell.content = (
        <span dir="ltr" data-sign={sign} className={SIGN_CLASS[sign]}>
          {cell.text}
        </span>
      );
    }
  });
  return { header: table.columns, rows };
}

const SUBTITLE_SEPARATOR = " · ";

function changeSign(
  change: number | undefined,
): keyof typeof SIGN_CLASS | null {
  if (change === undefined) return null;
  if (change > 0) return "positive";
  if (change < 0) return "negative";
  return "zero";
}

const MAX_PRINT_WAIT_FRAMES = 60;

// The grids re-render a few frames after paging is switched off; print once
// every row is on the page (or after about a second, whichever comes first).
function whenRowsShown(
  el: HTMLElement,
  rowCount: number,
  then: () => void,
): () => void {
  let frames = 0;
  let frame = 0;
  const check = () => {
    const shown = el.querySelectorAll(
      ".ag-center-cols-container .ag-row",
    ).length;
    if (shown >= rowCount || ++frames >= MAX_PRINT_WAIT_FRAMES) then();
    else frame = requestAnimationFrame(check);
  };
  frame = requestAnimationFrame(check);
  return () => cancelAnimationFrame(frame);
}

function printOnly(el: HTMLElement, title: string, onDone: () => void) {
  const previousTitle = document.title;
  const done = () => {
    document.body.classList.remove("print-dashboard");
    el.removeAttribute("data-print-target");
    document.title = previousTitle;
    window.removeEventListener("afterprint", done);
    onDone();
  };
  el.setAttribute("data-print-target", "");
  document.body.classList.add("print-dashboard");
  document.title = title;
  window.addEventListener("afterprint", done);
  window.print();
}

export default function DashboardBlock({ spec }: { spec: DashboardSpec }) {
  const ref = useRef<HTMLElement>(null);
  const [printing, setPrinting] = useState(false);
  const dir = detectDir(
    [spec.title, ...spec.kpis.map((k) => k.label), ...spec.notes].join(" "),
  );
  const percent = useMemo(
    () =>
      // Percentages in the UI language's digits.
      new Intl.NumberFormat(intlLocale(), {
        style: "percent",
        signDisplay: "exceptZero",
        maximumFractionDigits: 2,
      }),
    [],
  );
  const tables = useMemo(() => spec.tables.map(tableModel), [spec.tables]);

  const rowCount = spec.tables.reduce((n, table) => n + table.rows.length, 0);

  useEffect(() => {
    const el = ref.current;
    if (!printing || !el) return;
    return whenRowsShown(el, rowCount, () =>
      printOnly(el, spec.title, () => setPrinting(false)),
    );
  }, [printing, rowCount, spec.title]);

  return (
    <section
      ref={ref}
      dir={dir}
      data-dashboard
      className="my-3 space-y-3 rounded-xl border border-border bg-background p-4 tabular-nums"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-medium text-base">{spec.title}</h2>
          {(spec.subtitle || spec.asOf) && (
            <p className="text-muted-foreground text-xs">
              {[spec.subtitle, spec.asOf]
                .filter(Boolean)
                .join(SUBTITLE_SEPARATOR)}
            </p>
          )}
        </div>
        <button
          type="button"
          data-print-hide
          onClick={() => setPrinting(true)}
          className="flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-muted-foreground text-xs hover:bg-muted hover:text-foreground"
        >
          <Download className="size-3.5" />
          {t("chatDashboardDownloadPdf")}
        </button>
      </header>

      {spec.kpis.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {spec.kpis.map((k, i) => {
            const sign = changeSign(k.change);
            return (
              <div
                key={i}
                className="rounded-lg border border-border bg-muted p-2"
                data-kpi
              >
                <div className="text-muted-foreground text-xs">{k.label}</div>
                <div className="font-medium text-lg">
                  {k.value}
                  {k.unit && (
                    <span className="ms-1 font-normal text-muted-foreground text-xs">
                      {k.unit}
                    </span>
                  )}
                </div>
                {sign && (
                  <span
                    dir="ltr"
                    data-sign={sign}
                    className={cn("text-xs", SIGN_CLASS[sign])}
                  >
                    {percent.format(k.change! / 100)}
                  </span>
                )}
                {k.note && (
                  <div className="text-muted-foreground text-xs">{k.note}</div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {spec.charts.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {spec.charts.map((c, i) => (
            <figure
              key={i}
              className="rounded-lg border border-border p-2 break-inside-avoid"
            >
              <figcaption className="mb-1 font-medium text-sm">
                {c.title}
              </figcaption>
              <MiniChart
                type={c.type}
                categories={c.categories}
                series={c.series}
                unit={c.unit}
                dir={dir}
              />
            </figure>
          ))}
        </div>
      )}

      {spec.tables.map((table, i) => (
        <div key={i} className="break-inside-avoid">
          {table.title && (
            <h3 className="font-medium text-sm">{table.title}</h3>
          )}
          <InteractiveTable model={tables[i]!} dir={dir} printing={printing} />
        </div>
      ))}

      {spec.notes.length > 0 && (
        <ul className="ms-4 list-disc space-y-1 text-sm">
          {spec.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}

      {spec.source && (
        <footer className="border-border border-t pt-2 text-muted-foreground text-xs">
          {spec.source}
        </footer>
      )}
    </section>
  );
}
