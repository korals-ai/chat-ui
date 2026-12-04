import {
  AllCommunityModule,
  type ColDef,
  type GridApi,
  ModuleRegistry,
  themeQuartz,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import {
  ChartColumn,
  Columns3,
  Download,
  Maximize2,
  Sparkles,
} from "lucide-react";
import {
  type ComponentType,
  Fragment,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import ExpandDialog from "@/components/assistant-ui/ExpandDialog";
import TableAiPanel from "@/components/assistant-ui/grid/TableAiPanel";
import TableColumnsDialog from "@/components/assistant-ui/grid/TableColumnsDialog";
import {
  currentGridFeatures,
  loadProGridModules,
} from "@/components/assistant-ui/grid/proGrid";
import TablePager from "@/components/assistant-ui/TablePager";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { t } from "@/i18n";
import {
  cellOf,
  compareCells,
  HEADER_HEIGHT,
  isIndexColumn,
  isNumericColumn,
  pageCount,
  PAGE_SIZE,
  PAGE_SIZE_LARGE,
  ROW_HEIGHT,
  type TableCell,
  type TableModel,
} from "@/lib/chatTable";
import { excelFileName, tableXlsxBlob } from "@/lib/chatTableExport";
import { saveBlob } from "@/lib/saveBlob";
import {
  bodyMeasure,
  COLUMN_MIN_WIDTH,
  contentWidths,
} from "@/lib/tableColumns";
import { cn } from "@/lib/utils";

ModuleRegistry.registerModules([AllCommunityModule]);

const TableChartPanel = lazy(
  () => import("@/components/assistant-ui/TableChartPanel"),
);

const gridTheme = themeQuartz.withParams({
  backgroundColor: "var(--color-background)",
  foregroundColor: "var(--color-text)",
  headerBackgroundColor: "var(--color-surface-2)",
  headerTextColor: "var(--color-accent)",
  headerFontWeight: 600,
  oddRowBackgroundColor: {
    ref: "foregroundColor",
    mix: 0.04,
    onto: "backgroundColor",
  },
  borderColor: "var(--color-border)",
  accentColor: "var(--color-accent)",
  fontFamily: "inherit",
  fontSize: 13,
  headerFontSize: 13,
  rowHeight: ROW_HEIGHT,
  headerHeight: HEADER_HEIGHT,
  wrapperBorder: false,
  wrapperBorderRadius: 0,
  spacing: 6,
});

const CHART_BOX = "mt-2 flex h-72 rounded-lg border border-border p-3 text-xs";
const TOOL_BUTTON =
  "flex items-center gap-1 rounded-md px-2 py-0.5 text-muted-foreground text-xs hover:bg-muted hover:text-foreground";
const ICON_BUTTON =
  "rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground";

type Row = Record<string, TableCell>;

type InteractiveTableProps = {
  model: TableModel;
  dir: "rtl" | "ltr";
  Cell?: ComponentType<{ children?: ReactNode }>;
  printing?: boolean;
  /** Inside the enlarge dialog: longer pages, no enlarge control. */
  large?: boolean;
};

export default function InteractiveTable({
  model,
  dir,
  Cell = Fragment,
  printing = false,
  large = false,
}: InteractiveTableProps) {
  const [api, setApi] = useState<GridApi<Row> | null>(null);
  const [page, setPage] = useState(0);
  const [chartOpen, setChartOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const features = currentGridFeatures();
  const [proReady, setProReady] = useState(!features.pro);
  const tableRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!features.pro) return;
    let cancelled = false;
    void loadProGridModules().then(() => {
      if (!cancelled) setProReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [features.pro]);

  useEffect(() => {
    if (!api) return;
    const clearIfOutside = (event: PointerEvent) => {
      const root = tableRef.current;
      const target = event.target;
      if (!root || !(target instanceof Node)) return;
      if (!root.contains(target)) api.clearCellSelection();
    };
    const clearOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") api.clearCellSelection();
    };
    document.addEventListener("pointerdown", clearIfOutside, true);
    document.addEventListener("keydown", clearOnEscape);
    return () => {
      document.removeEventListener("pointerdown", clearIfOutside, true);
      document.removeEventListener("keydown", clearOnEscape);
    };
  }, [api]);

  const { header, rows } = model;

  const rowData = useMemo<Row[]>(
    () =>
      rows.map((r) =>
        Object.fromEntries(header.map((_, i) => [`c${i}`, r[i] ?? cellOf("")])),
      ),
    [header, rows],
  );

  const widths = useMemo(() => contentWidths(model, bodyMeasure()), [model]);

  const headerKey = JSON.stringify(header);
  const columnDefs = useMemo<ColDef<Row>[]>(
    () =>
      (JSON.parse(headerKey) as string[]).map((name, i) => {
        const width = widths[i] ?? COLUMN_MIN_WIDTH;
        return {
          field: `c${i}`,
          headerName: name,
          cellDataType: false,
          comparator: (a: TableCell, b: TableCell) => compareCells(a, b),
          cellRenderer: ({ value }: { value: TableCell }) => (
            <Cell>{value.content}</Cell>
          ),
          cellClass: "tabular-nums",
          wrapText: true,
          autoHeight: true,
          minWidth: width,
          flex: width,
          unSortIcon: true,
          filter: isNumericColumn(rows, i)
            ? "agNumberColumnFilter"
            : "agTextColumnFilter",
          enableRowGroup: true,
          enablePivot: true,
          enableValue: isNumericColumn(rows, i),
        };
      }),
    [headerKey, Cell, widths, rows],
  );

  const numericColumns = useMemo(
    () => header.map((_, i) => i).filter((i) => isNumericColumn(rows, i)),
    [header, rows],
  );
  const categoryColumn = Math.max(
    header.findIndex((_, i) => !numericColumns.includes(i)),
    0,
  );
  const chartColumns = numericColumns.filter(
    (c) => c !== categoryColumn && !isIndexColumn(header[c] ?? "", rows, c),
  );
  const canChart = chartColumns.length > 0;

  const pageSize = large ? PAGE_SIZE_LARGE : PAGE_SIZE;
  const pages = pageCount(rows.length, pageSize);
  const paged = pages > 1 && !printing;

  return (
    <div ref={tableRef} className="my-2" data-interactive-table>
      <div className="mb-1 flex items-center justify-end gap-1" data-print-hide>
        {features.ai && (
          <button
            type="button"
            aria-pressed={aiOpen}
            onClick={() => setAiOpen((value) => !value)}
            className={cn(TOOL_BUTTON, aiOpen && "bg-muted text-foreground")}
          >
            <Sparkles className="size-3.5" />
            {t("tableAi")}
          </button>
        )}
        {features.pro && (
          <button
            type="button"
            aria-label={t("tableAiColumns")}
            title={t("tableAiColumns")}
            onClick={() => setColumnsOpen(true)}
            className={ICON_BUTTON}
          >
            <Columns3 className="size-4" />
          </button>
        )}
        {canChart && (
          <button
            type="button"
            aria-pressed={chartOpen}
            onClick={() => setChartOpen((v) => !v)}
            className={cn(TOOL_BUTTON, chartOpen && "bg-muted text-foreground")}
          >
            <ChartColumn className="size-3.5" />
            {t("tableChart")}
          </button>
        )}
        {!large && (
          <button
            type="button"
            aria-label={t("expandTable")}
            title={t("expandTable")}
            onClick={() => setExpanded(true)}
            className={ICON_BUTTON}
          >
            <Maximize2 className="size-4" />
          </button>
        )}
        <button
          type="button"
          aria-label={t("downloadExcel")}
          title={t("downloadExcel")}
          onClick={() => saveBlob(tableXlsxBlob(model, dir), excelFileName())}
          className={ICON_BUTTON}
        >
          <Download className="size-4" />
        </button>
      </div>
      {features.ai && aiOpen && api && (
        <TableAiPanel
          api={api}
          model={model}
          dir={dir}
          onClose={() => setAiOpen(false)}
        />
      )}
      {!proReady ? (
        <div
          aria-busy="true"
          className="h-24 animate-pulse rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)]"
        />
      ) : (
        <div
          dir={dir}
          className="overflow-hidden rounded-lg border border-border"
        >
          <AgGridReact<Row>
            theme={gridTheme}
            rowData={rowData}
            columnDefs={columnDefs}
            defaultColDef={{
              sortable: true,
              resizable: true,
              unSortIcon: true,
              enableRowGroup: features.pro,
              enablePivot: features.pro,
            }}
            enableRtl={dir === "rtl"}
            domLayout="autoHeight"
            scrollbarWidth={8}
            headerHeight={HEADER_HEIGHT}
            enableCellTextSelection={!features.pro}
            enableCharts={features.pro}
            cellSelection={features.pro}
            ensureDomOrder
            suppressCellFocus
            pagination={paged}
            paginationPageSize={pageSize}
            suppressPaginationPanel
            onGridReady={(e) => setApi(e.api)}
            onSortChanged={(e) => e.api.paginationGoToFirstPage()}
            onPaginationChanged={(e) =>
              setPage(e.api.paginationGetCurrentPage())
            }
          />
          {paged && (
            <TablePager
              page={page}
              pages={pages}
              dir={dir}
              onPage={(p) => api?.paginationGoToPage(p)}
            />
          )}
        </div>
      )}
      {features.pro && api && (
        <TableColumnsDialog
          api={api}
          open={columnsOpen}
          onOpenChange={setColumnsOpen}
          dir={dir}
        />
      )}
      {chartOpen && canChart && (
        <ErrorBoundary
          fallback={() => (
            <div
              role="alert"
              dir={dir}
              className={cn(CHART_BOX, "items-center justify-center gap-2")}
            >
              <span className="text-muted-foreground">{t("chartFailed")}</span>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-md border border-border px-2 py-0.5 hover:bg-muted"
              >
                {t("retry")}
              </button>
            </div>
          )}
        >
          <Suspense
            fallback={
              <div
                role="status"
                dir={dir}
                className={cn(
                  CHART_BOX,
                  "items-center justify-center text-muted-foreground",
                )}
              >
                {t("chartLoading")}
              </div>
            }
          >
            <TableChartPanel
              model={model}
              dir={dir}
              categoryColumn={categoryColumn}
              numericColumns={chartColumns}
              large={large}
            />
          </Suspense>
        </ErrorBoundary>
      )}
      {expanded && (
        <ExpandDialog
          open
          onOpenChange={(open) => {
            if (!open) setExpanded(false);
          }}
          title={t("expandTable")}
          dir={dir}
        >
          <InteractiveTable model={model} dir={dir} Cell={Cell} large />
        </ExpandDialog>
      )}
    </div>
  );
}
