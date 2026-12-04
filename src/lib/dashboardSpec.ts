type DashboardKpi = {
  label: string;
  value: string | number;
  unit?: string;
  change?: number;
  note?: string;
};

type DashboardChart = {
  title: string;
  type: "bar" | "barh" | "line";
  categories: string[];
  series: Array<{ name: string; values: Array<number | null> }>;
  unit?: string;
};

export type DashboardTable = {
  title?: string;
  columns: string[];
  rows: Array<Array<string | number | null>>;
};

export type DashboardSpec = {
  version: 1;
  title: string;
  subtitle?: string;
  asOf?: string;
  source?: string;
  kpis: DashboardKpi[];
  charts: DashboardChart[];
  tables: DashboardTable[];
  notes: string[];
};

export const DASHBOARD_LIMITS = {
  kpis: 8,
  charts: 6,
  tables: 4,
  rows: 500,
} as const;

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === "string";
const isNum = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const optStr = (v: unknown) => v === undefined || isStr(v);
const optNum = (v: unknown) => v === undefined || isNum(v);

function list<T>(v: unknown, max: number, item: (x: unknown) => x is T) {
  if (v === undefined) return [] as T[];
  if (!Array.isArray(v) || v.length > max || !v.every(item)) return null;
  return v as T[];
}

const isKpi = (k: unknown): k is DashboardKpi =>
  isObj(k) &&
  isStr(k.label) &&
  (isStr(k.value) || isNum(k.value)) &&
  optStr(k.unit) &&
  optNum(k.change) &&
  optStr(k.note);

const isChart = (c: unknown): c is DashboardChart =>
  isObj(c) &&
  isStr(c.title) &&
  (c.type === "bar" || c.type === "barh" || c.type === "line") &&
  Array.isArray(c.categories) &&
  c.categories.every(isStr) &&
  Array.isArray(c.series) &&
  c.series.length > 0 &&
  c.series.every(
    (s) =>
      isObj(s) &&
      isStr(s.name) &&
      Array.isArray(s.values) &&
      s.values.length === (c.categories as unknown[]).length &&
      s.values.every((v) => v === null || isNum(v)),
  ) &&
  optStr(c.unit);

const isTable = (t: unknown): t is DashboardTable =>
  isObj(t) &&
  optStr(t.title) &&
  Array.isArray(t.columns) &&
  t.columns.length > 0 &&
  t.columns.every(isStr) &&
  Array.isArray(t.rows) &&
  t.rows.length <= DASHBOARD_LIMITS.rows &&
  t.rows.every(
    (r) =>
      Array.isArray(r) &&
      r.length <= (t.columns as unknown[]).length &&
      r.every((v) => v === null || isStr(v) || isNum(v)),
  );

export function parseDashboardSpec(code: string): DashboardSpec | null {
  let raw: unknown;
  try {
    raw = JSON.parse(code);
  } catch {
    return null;
  }
  if (!isObj(raw) || raw.version !== 1 || !isStr(raw.title)) return null;
  if (!optStr(raw.subtitle) || !optStr(raw.asOf) || !optStr(raw.source))
    return null;
  const kpis = list(raw.kpis, DASHBOARD_LIMITS.kpis, isKpi);
  const charts = list(raw.charts, DASHBOARD_LIMITS.charts, isChart);
  const tables = list(raw.tables, DASHBOARD_LIMITS.tables, isTable);
  const notes = list(raw.notes, Infinity, isStr);
  if (!kpis || !charts || !tables || !notes) return null;
  return {
    version: 1,
    title: raw.title,
    subtitle: raw.subtitle as string | undefined,
    asOf: raw.asOf as string | undefined,
    source: raw.source as string | undefined,
    kpis,
    charts,
    tables,
    notes,
  };
}
