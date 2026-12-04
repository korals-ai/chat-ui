import {
  type AgCartesianChartOptions,
  type AgChartInstance,
  AllCommunityModule,
  ModuleRegistry,
} from "ag-charts-community";
import { AgCharts } from "ag-charts-react";
import { forwardRef, useMemo } from "react";

import { seriesFills, signFills } from "@/lib/chartPalette";
import { cssToken } from "@/lib/cssToken";
import { useTheme } from "@/lib/theme";

ModuleRegistry.registerModules([AllCommunityModule]);

export type ChartType = "bar" | "barh" | "line";

type ChartSeries = { name: string; values: Array<number | null> };

type MiniChartProps = {
  type: ChartType;
  categories: string[];
  series: ChartSeries[];
  unit?: string;
  dir: "rtl" | "ltr";
  size?: "normal" | "large";
};

const MiniChart = forwardRef<AgChartInstance, MiniChartProps>(
  function MiniChart(
    { type, categories, series, unit, dir, size = "normal" },
    ref,
  ) {
    const theme = useTheme((s) => s.theme);
    const options = useMemo<AgCartesianChartOptions>(() => {
      const rtl = dir === "rtl";
      const fills = seriesFills(series.length);
      const horizontal = type === "barh";
      const sign =
        type !== "line" && series.length === 1
          ? signFills(series[0]?.values ?? [])
          : null;
      return {
        data: categories.map((category, i) => ({
          category,
          ...Object.fromEntries(series.map((s, k) => [`s${k}`, s.values[i]])),
        })),
        series: series.map((s, k) =>
          type === "line"
            ? { type: "line", xKey: "category", yKey: `s${k}`, yName: s.name }
            : {
                type: "bar",
                direction: horizontal ? "horizontal" : "vertical",
                xKey: "category",
                yKey: `s${k}`,
                yName: s.name,
                ...(sign && {
                  itemStyler: ({ yValue }: { yValue: unknown }) => ({
                    fill: Number(yValue) < 0 ? sign.negative : sign.positive,
                  }),
                }),
              },
        ),
        axes: {
          x: {
            type: "category",
            position: horizontal ? (rtl ? "right" : "left") : "bottom",
            reverse: rtl && !horizontal,
          },
          y: {
            type: "number",
            position: horizontal ? "bottom" : rtl ? "right" : "left",
            reverse: rtl && horizontal,
            title: unit ? { text: unit } : undefined,
          },
        },
        legend: { enabled: series.length > 1, position: "bottom" },
        theme: {
          baseTheme: theme === "dark" ? "ag-default-dark" : "ag-default",
          palette: { fills, strokes: fills },
          params: {
            backgroundColor: cssToken("--color-background"),
            foregroundColor: cssToken("--color-text"),
            textColor: cssToken("--color-text"),
            subtleTextColor: cssToken("--color-text-dim"),
            gridLineColor: cssToken("--color-border"),
            axisColor: cssToken("--color-border"),
            fontFamily: getComputedStyle(document.body).fontFamily,
          },
        },
      };
    }, [type, categories, series, unit, dir, theme]);

    return (
      <div
        className={
          size === "large" ? "h-[70vh] min-h-72 w-full" : "h-72 w-full"
        }
        data-testid="mini-chart"
      >
        <AgCharts ref={ref} options={options} style={{ height: "100%" }} />
      </div>
    );
  },
);

export default MiniChart;
