import { useMemo, useState } from "react";
import type { GridApi, GridState } from "ag-grid-community";
import { Copy, Sparkles, Undo2, X } from "lucide-react";

import { t } from "@/i18n";
import type { TableModel } from "@/lib/chatTable";
import { cn } from "@/lib/utils";

import {
  aiColumnsFromModel,
  applyGridStatePatch,
  buildGridStateSchema,
  parseLocalGridCommand,
  type TAiColumn,
  type TAiLocalAction,
} from "./aiToolkit";
import { interpretWithChatModel } from "./modelIntent";

const BUTTON =
  "rounded-md border border-[var(--color-border)] px-2 py-0.5 text-xs text-[var(--color-text)] hover:bg-[var(--color-surface-2)] disabled:opacity-50";

function firstColumn(
  columns: TAiColumn[],
  kind: TAiColumn["kind"],
  skip = 0,
): TAiColumn | null {
  return columns.filter((column) => column.kind === kind)[skip] ?? null;
}

export default function TableAiPanel({
  api,
  model,
  dir,
  onClose,
}: {
  api: GridApi;
  model: TableModel;
  dir: "rtl" | "ltr";
  onClose: () => void;
}) {
  const columns = useMemo(() => aiColumnsFromModel(model), [model]);
  const [text, setText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [previous, setPrevious] = useState<GridState | null>(null);
  const [busy, setBusy] = useState(false);

  const suggestions = useMemo(() => {
    const numeric = firstColumn(columns, "number");
    const textColumn = firstColumn(columns, "text");
    const hideTarget = columns[columns.length - 1];
    const items: string[] = [];
    if (numeric) items.push(t("tableAiSortBy", { column: numeric.name }));
    if (textColumn)
      items.push(t("tableAiGroupBy", { column: textColumn.name }));
    if (hideTarget)
      items.push(t("tableAiHideColumn", { column: hideTarget.name }));
    items.push(t("tableAiExportExcel"));
    return items.slice(0, 4);
  }, [columns]);

  const applyTotals = (totals: { sums: string[]; avgs: string[] }) => {
    setPrevious(api.getState());
    api.setGridOption("grandTotalRow", "bottom");
    api.applyColumnState({
      state: [
        ...totals.sums.map((colId) => ({ colId, aggFunc: "sum" })),
        ...totals.avgs.map((colId) => ({ colId, aggFunc: "avg" })),
      ],
      defaultState: { aggFunc: null },
    });
  };

  const runAction = (action: TAiLocalAction) => {
    switch (action) {
      case "reset":
        setPrevious(api.getState());
        api.resetColumnState();
        api.setFilterModel(null);
        applyGridStatePatch(api, {
          sort: { sortModel: [] },
          rowGroup: { groupColIds: [] },
          filter: { filterModel: {} },
        });
        return;
      case "clear-filter":
        setPrevious(api.getState());
        api.setFilterModel(null);
        return;
      case "export-excel":
        api.exportDataAsExcel();
        return;
      case "export-csv":
        api.exportDataAsCsv();
        return;
      case "chart": {
        const columnIds = api
          .getAllGridColumns()
          .map((column) => column.getColId());
        api.createRangeChart({
          cellRange: {
            rowStartIndex: 0,
            rowEndIndex: api.getLastDisplayedRowIndex(),
            columns: columnIds,
          },
          chartType: "line",
        });
        return;
      }
      default:
        return;
    }
  };

  const run = async (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed || busy) return;
    const result = parseLocalGridCommand(trimmed, columns);
    const localHandled = Boolean(
      result.patch ?? result.action ?? result.totals,
    );

    if (localHandled) {
      if (result.patch) {
        setPrevious(api.getState());
        applyGridStatePatch(api, result.patch);
      } else if (result.totals) {
        applyTotals(result.totals);
      } else if (result.action) {
        runAction(result.action);
      }
      setFailed(false);
      setMessage(t(result.messageKey, result.messageVars));
      return;
    }

    // The deterministic parser did not recognise the phrasing: ask the same
    // model that powers the chat, with the grid schema + current state.
    setBusy(true);
    setFailed(false);
    setMessage(t("tableAiThinking"));
    try {
      const state = await interpretWithChatModel(api, trimmed, columns);
      if (state) {
        setPrevious(api.getState());
        api.setState(state);
        setMessage(t("tableAiModelApplied"));
        return;
      }
      setFailed(true);
      setMessage(t(result.messageKey, result.messageVars));
    } catch {
      setFailed(true);
      setMessage(t(result.messageKey, result.messageVars));
    } finally {
      setBusy(false);
    }
  };

  const undo = () => {
    if (!previous) return;
    api.setState(previous);
    setPrevious(null);
    setMessage(t("tableAiUndo"));
    setFailed(false);
  };

  const copySchema = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(buildGridStateSchema(api), null, 2),
      );
      setMessage(t("tableAiCopied"));
      setFailed(false);
    } catch {
      setFailed(true);
      setMessage(t("tableAiNoMatch"));
    }
  };

  return (
    <div
      dir={dir}
      className="mb-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-2 text-xs"
    >
      <div className="mb-1 flex items-center justify-between">
        <span className="flex items-center gap-1 font-medium text-[var(--color-text)]">
          <Sparkles className="size-3.5" />
          {t("tableAi")}
        </span>
        <button
          type="button"
          aria-label={t("shellClose")}
          className="rounded p-0.5 text-[var(--color-text-dim)] hover:bg-[var(--color-surface)]"
          onClick={onClose}
        >
          <X className="size-3.5" />
        </button>
      </div>

      <p className="mb-1 text-[var(--color-text-dim)]">{t("tableAiHint")}</p>

      <div className="flex gap-1">
        <input
          type="text"
          value={text}
          dir="auto"
          placeholder={t("tableAiPlaceholder")}
          aria-label={t("tableAi")}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") run(text);
          }}
          className="min-w-0 flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-[var(--color-text)] outline-none focus:border-[var(--color-accent)]"
        />
        <button
          type="button"
          className={BUTTON}
          disabled={!text.trim()}
          onClick={() => run(text)}
        >
          {t("tableAiRun")}
        </button>
      </div>

      <div className="mt-1 flex flex-wrap gap-1">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-caption text-[var(--color-text-dim)] hover:text-[var(--color-text)]"
            onClick={() => {
              setText(suggestion);
              run(suggestion);
            }}
          >
            {suggestion}
          </button>
        ))}
      </div>

      {message && (
        <p
          role="status"
          className={cn(
            "mt-1 rounded px-2 py-1",
            failed
              ? "bg-[var(--color-danger-bg,var(--color-surface))] text-[var(--color-danger,var(--color-text))]"
              : "text-[var(--color-text-dim)]",
          )}
        >
          {message}
        </p>
      )}

      <div className="mt-1 flex justify-end gap-1">
        <button
          type="button"
          className={BUTTON}
          disabled={!previous}
          onClick={undo}
        >
          <span className="inline-flex items-center gap-1">
            <Undo2 className="size-3" />
            {t("tableAiUndo")}
          </span>
        </button>
        <button
          type="button"
          className={BUTTON}
          onClick={() => void copySchema()}
        >
          <span className="inline-flex items-center gap-1">
            <Copy className="size-3" />
            {t("tableAiCopySchema")}
          </span>
        </button>
      </div>
    </div>
  );
}
