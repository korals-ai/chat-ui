import type { AgChartInstance } from "ag-charts-community";
import { Download, Maximize2 } from "lucide-react";
import { useRef, useState } from "react";

import ExpandDialog from "@/components/assistant-ui/ExpandDialog";
import MiniChart, { type ChartType } from "@/components/assistant-ui/MiniChart";
import { type MessageKey, t } from "@/i18n";
import type { TableModel } from "@/lib/chatTable";
import {
  brandLogoUrl,
  chartPngBlob,
  imageFileName,
} from "@/lib/chatTableExport";
import { cssToken } from "@/lib/cssToken";
import { saveBlob } from "@/lib/saveBlob";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const TYPES: Array<{ type: ChartType; label: MessageKey }> = [
  { type: "bar", label: "chartBar" },
  { type: "barh", label: "chartBarHorizontal" },
  { type: "line", label: "chartLine" },
];

const EXPORT_WIDTH = 1600;
const EXPORT_HEIGHT = 900;

const chip = (on: boolean) =>
  cn(
    "rounded-md border px-2 py-0.5 text-xs",
    on
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border bg-background text-muted-foreground hover:text-foreground",
  );

const ICON_BUTTON =
  "rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground";

async function downloadChart(
  chart: AgChartInstance | null,
  theme: "light" | "dark",
  dir: "rtl" | "ltr",
): Promise<void> {
  if (!chart) return;
  const dataUrl = await chart.getImageDataURL({
    width: EXPORT_WIDTH,
    height: EXPORT_HEIGHT,
  });
  const blob = await chartPngBlob(
    dataUrl,
    {
      background: cssToken("--color-background"),
      ink: cssToken("--color-text"),
      muted: cssToken("--color-text-dim"),
      fontFamily: getComputedStyle(document.body).fontFamily,
      dir,
    },
    brandLogoUrl(theme),
  );
  saveBlob(blob, imageFileName());
}

export default function TableChartPanel({
  model,
  dir,
  categoryColumn,
  numericColumns,
  large = false,
}: {
  model: TableModel;
  dir: "rtl" | "ltr";
  categoryColumn: number;
  numericColumns: number[];
  large?: boolean;
}) {
  const theme = useTheme((s) => s.theme);
  const [type, setType] = useState<ChartType>("bar");
  const [picked, setPicked] = useState<number[]>(numericColumns.slice(0, 1));
  const [expanded, setExpanded] = useState(false);
  const chartRef = useRef<AgChartInstance>(null);
  const expandedChartRef = useRef<AgChartInstance>(null);

  const toggle = (col: number) =>
    setPicked((cur) =>
      cur.includes(col)
        ? cur.filter((c) => c !== col)
        : numericColumns.filter((c) => c === col || cur.includes(c)),
    );

  const categories = model.rows.map((r) => r[categoryColumn]?.text ?? "");
  const series = picked.map((col) => ({
    name: model.header[col] ?? "",
    values: model.rows.map((r) => r[col]?.num ?? null),
  }));

  return (
    <div className="mt-2 rounded-lg border border-border p-2" dir={dir}>
      <div className="mb-2 flex flex-wrap items-center gap-1">
        {TYPES.map((item) => (
          <button
            key={item.type}
            type="button"
            aria-pressed={type === item.type}
            className={chip(type === item.type)}
            onClick={() => setType(item.type)}
          >
            {t(item.label)}
          </button>
        ))}
        <span className="mx-1 h-4 w-px bg-border" />
        {numericColumns.map((col) => (
          <button
            key={col}
            type="button"
            aria-pressed={picked.includes(col)}
            className={chip(picked.includes(col))}
            onClick={() => toggle(col)}
          >
            {model.header[col]}
          </button>
        ))}
        <span className="ms-auto flex items-center gap-1" data-print-hide>
          {!large && (
            <button
              type="button"
              aria-label={t("expandChart")}
              title={t("expandChart")}
              onClick={() => setExpanded(true)}
              className={ICON_BUTTON}
            >
              <Maximize2 className="size-4" />
            </button>
          )}
          <button
            type="button"
            aria-label={t("downloadImage")}
            title={t("downloadImage")}
            onClick={() => void downloadChart(chartRef.current, theme, dir)}
            className={ICON_BUTTON}
          >
            <Download className="size-4" />
          </button>
        </span>
      </div>
      <MiniChart
        ref={chartRef}
        type={type}
        dir={dir}
        categories={categories}
        series={series}
        size={large ? "large" : "normal"}
      />
      {expanded && (
        <ExpandDialog
          open
          onOpenChange={(open) => {
            if (!open) setExpanded(false);
          }}
          title={t("expandChart")}
          dir={dir}
        >
          <div className="mb-2 flex justify-end">
            <button
              type="button"
              aria-label={t("downloadImage")}
              title={t("downloadImage")}
              onClick={() =>
                void downloadChart(expandedChartRef.current, theme, dir)
              }
              className={ICON_BUTTON}
            >
              <Download className="size-4" />
            </button>
          </div>
          <MiniChart
            ref={expandedChartRef}
            type={type}
            dir={dir}
            categories={categories}
            series={series}
            size="large"
          />
        </ExpandDialog>
      )}
    </div>
  );
}
