import type { GridApi, GridState } from "ag-grid-community";

import type { MessageKey } from "@/i18n";
import { isNumericColumn, type TableModel } from "@/lib/chatTable";

/**
 * AG Grid AI Toolkit glue for assistant tables.
 *
 * The toolkit itself is `api.getStructuredSchema()`: JSON Schema describing the
 * grid state. A model returns a `GridState` for `api.setState()`. Nothing here
 * reads cell text into the schema; only column names/types and the current
 * state cross the boundary.
 */

type TAiColumnKind = "text" | "number";
export type TAiColumn = { colId: string; name: string; kind: TAiColumnKind };

/** Derive the parser's column list from the chat table model. */
export function aiColumnsFromModel(model: TableModel): TAiColumn[] {
  return model.header.map((name, index) => ({
    colId: `c${index}`,
    name: name.trim() || `c${index}`,
    kind: isNumericColumn(model.rows, index) ? "number" : "text",
  }));
}

export function buildGridStateSchema(api: GridApi): unknown {
  return {
    type: "object",
    properties: { gridState: api.getStructuredSchema() },
    required: ["gridState"],
    additionalProperties: false,
  };
}

export function applyGridStatePatch(
  api: GridApi,
  patch: Partial<GridState>,
): GridState {
  const next: GridState = { ...api.getState(), ...patch };
  api.setState(next);
  return next;
}

const EXTENDED_ARABIC_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

function normalizeDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (char) => {
    const extended = EXTENDED_ARABIC_DIGITS.indexOf(char);
    return String(extended >= 0 ? extended : ARABIC_DIGITS.indexOf(char));
  });
}

function normalizeText(value: string): string {
  return normalizeDigits(value)
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Longest column name mentioned in the prompt. */
export function matchColumn(
  prompt: string,
  columns: TAiColumn[],
): TAiColumn | null {
  const text = normalizeText(prompt);
  const matches = columns
    .map((column) => ({ column, needle: normalizeText(column.name) }))
    .filter(({ needle }) => needle.length > 1 && text.includes(needle))
    .sort((a, b) => b.needle.length - a.needle.length);
  return matches[0]?.column ?? null;
}

function parseValue(raw: string, kind: TAiColumnKind): string | number | null {
  const cleaned = normalizeDigits(raw)
    .replace(/[«»"'`]/g, "")
    .replace(/[.،,]$/g, "")
    .trim();
  if (!cleaned) return null;
  if (kind === "number") {
    const numeric = Number(cleaned.replace(/,/g, ""));
    return Number.isFinite(numeric) ? numeric : null;
  }
  return cleaned;
}

export type TAiLocalAction =
  | "reset"
  | "clear-filter"
  | "export-csv"
  | "export-excel"
  | "chart"
  | "totals";

type TAiLocalResult = {
  patch?: Partial<GridState>;
  action?: TAiLocalAction;
  /** For `totals`: sum these columns, average the rest. */
  totals?: { sums: string[]; avgs: string[] };
  column?: TAiColumn;
  messageKey: MessageKey;
  messageVars?: Record<string, string | number>;
};

const NUMBER_OPERATORS: Array<[RegExp, "equals" | "greaterThan" | "lessThan"]> =
  [
    [/(بزرگتر|بیشتر|بالاتر|greater|>)/, "greaterThan"],
    [/(کوچکتر|کمتر|پایین‌تر|پایینتر|less|<)/, "lessThan"],
    [/(برابر|مساوی|equals|=)/, "equals"],
  ];

const TEXT_OPERATORS: Array<[RegExp, "contains" | "equals" | "notContains"]> = [
  [/(شامل نباشد|not contains)/, "notContains"],
  [/(شامل|حاوی|contains)/, "contains"],
  [/(برابر|مساوی|equals)/, "equals"],
];

function numberFilter(
  column: TAiColumn,
  prompt: string,
): Partial<GridState> | null {
  const text = normalizeText(prompt);
  const operator =
    NUMBER_OPERATORS.find(([pattern]) => pattern.test(text))?.[1] ?? "equals";
  const match =
    /(?:بزرگتر|بیشتر|بالاتر|کوچکتر|کمتر|پایین‌تر|پایینتر|برابر|مساوی|greater|less|equals|[<>=])\s*(?:از|than)?\s*([\d,.]+)/i.exec(
      normalizeDigits(prompt),
    );
  const raw = match?.[1];
  const value = raw ? parseValue(raw, "number") : null;
  if (value === null) return null;
  return {
    filter: {
      filterModel: {
        [column.colId]: { filterType: "number", type: operator, filter: value },
      },
    },
  };
}

function textFilter(
  column: TAiColumn,
  prompt: string,
): Partial<GridState> | null {
  const text = normalizeText(prompt);
  const operator =
    TEXT_OPERATORS.find(([pattern]) => pattern.test(text))?.[1] ?? "contains";
  const match =
    /(?:شامل|حاوی|برابر|مساوی|contains|equals)\s*(?:از|با|than)?\s*["']?(.+?)["']?$/i.exec(
      normalizeDigits(prompt).trim(),
    );
  const raw = match?.[1];
  const value = raw ? parseValue(raw, "text") : null;
  if (value === null) return null;
  return {
    filter: {
      filterModel: {
        [column.colId]: {
          filterType: "text",
          type: operator,
          filter: String(value),
        },
      },
    },
  };
}

/**
 * Deterministic locale-aware command parser: sort, filter, group, hide/show,
 * export, chart, reset. Used by the AI panel when no model transport is wired.
 */
export function parseLocalGridCommand(
  prompt: string,
  columns: TAiColumn[],
): TAiLocalResult {
  const text = normalizeText(prompt);
  if (!text) return { messageKey: "tableAiNoMatch" };

  if (/(بازنشانی|ریست|reset)/.test(text)) {
    return { action: "reset", messageKey: "tableAiReset" };
  }
  if (/(اکسل|xlsx|excel)/.test(text)) {
    return { action: "export-excel", messageKey: "tableAiExported" };
  }
  if (/(csv|سی ?اس ?وی)/.test(text)) {
    return { action: "export-csv", messageKey: "tableAiExported" };
  }
  if (/(نمودار|چارت|chart)/.test(text)) {
    return { action: "chart", messageKey: "tableAiCharted" };
  }
  if (/(حذف فیلتر|فیلتر.*(پاک|حذف)|clear filter)/.test(text)) {
    return { action: "clear-filter", messageKey: "tableAiReset" };
  }

  const column = matchColumn(prompt, columns);

  const wantsSum = /(جمع|مجموع|سرجمع|sum|total)/.test(text);
  const wantsAvg = /(میانگین|average|avg)/.test(text);
  const wantsTotals =
    /(ردیف جمع|جمع کل|جمع‌بندی|جمع بندی|total row|grand total)/.test(text) ||
    wantsSum ||
    wantsAvg;
  if (wantsTotals) {
    const numeric = columns.filter((item) => item.kind === "number");
    if (numeric.length === 0) {
      return { messageKey: "tableAiNoNumeric" };
    }
    const mentioned = column?.kind === "number" ? column : null;
    const valueColumn =
      mentioned ??
      numeric.find((item) => /ارزش|value|مبلغ/i.test(item.name)) ??
      null;

    let sums: string[] = [];
    let avgs: string[] = [];
    if (wantsSum && wantsAvg) {
      const sumColumn = valueColumn ?? numeric[0];
      sums = sumColumn ? [sumColumn.colId] : [];
      avgs = numeric
        .filter((item) => !sums.includes(item.colId))
        .map((item) => item.colId);
    } else if (wantsAvg) {
      avgs = numeric.map((item) => item.colId);
    } else {
      sums = mentioned ? [mentioned.colId] : numeric.map((item) => item.colId);
    }

    const messageKey =
      sums.length && avgs.length
        ? "tableAiTotals"
        : avgs.length
          ? "tableAiAverage"
          : "tableAiSum";
    return {
      action: "totals",
      totals: { sums, avgs },
      messageKey,
      messageVars: { column: valueColumn?.name ?? "" },
    };
  }
  if (!column) return { messageKey: "tableAiNoMatch" };

  if (/(مخفی|پنهان|hide)/.test(text)) {
    return {
      column,
      patch: { columnVisibility: { hiddenColIds: [column.colId] } },
      messageKey: "tableAiHidden",
      messageVars: { column: column.name },
    };
  }
  if (/(نمایش|نشان|آشکار|show)/.test(text)) {
    return {
      column,
      patch: { columnVisibility: { hiddenColIds: [] } },
      messageKey: "tableAiShown",
      messageVars: { column: column.name },
    };
  }
  if (/(گروه|group)/.test(text)) {
    return {
      column,
      patch: { rowGroup: { groupColIds: [column.colId] } },
      messageKey: "tableAiGrouped",
      messageVars: { column: column.name },
    };
  }
  if (/(مرتب|sort)/.test(text)) {
    const direction = /(نزولی|desc|بیشترین|بالاترین)/.test(text)
      ? "desc"
      : "asc";
    return {
      column,
      patch: {
        sort: { sortModel: [{ colId: column.colId, sort: direction }] },
      },
      messageKey: "tableAiSorted",
      messageVars: { column: column.name, direction },
    };
  }
  if (
    /(فیلتر|filter|فقط|شامل|برابر|بیشتر|کمتر|بزرگتر|کوچکتر|بالاتر|پایین‌تر|پایینتر|حاوی|equals|greater|less)/.test(
      text,
    )
  ) {
    const patch =
      column.kind === "number"
        ? numberFilter(column, prompt)
        : textFilter(column, prompt);
    if (!patch) {
      return {
        column,
        messageKey: "tableAiNoValue",
        messageVars: { column: column.name },
      };
    }
    return {
      column,
      patch,
      messageKey: "tableAiFiltered",
      messageVars: { column: column.name },
    };
  }

  return { messageKey: "tableAiNoMatch" };
}
