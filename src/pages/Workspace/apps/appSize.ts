import { intlLocale, t } from "@/i18n";

// The size an app runs at, read from its Score file's container limits
// (score.dev/v1b1: containers.<name>.resources.limits.{cpu, memory}). Limits
// are also the requests, so this is what the app
// holds while it runs.

const MEMORY_UNITS: Record<string, number> = {
  "": 1,
  k: 1e3,
  M: 1e6,
  G: 1e9,
  Ki: 1024,
  Mi: 1024 ** 2,
  Gi: 1024 ** 3,
};

function cpuCores(raw: unknown): number | null {
  const text = typeof raw === "number" ? String(raw) : raw;
  if (typeof text !== "string") return null;
  const match = /^(\d+(?:\.\d+)?)(m?)$/.exec(text.trim());
  if (!match) return null;
  const value = Number(match[1]);
  return match[2] === "m" ? value / 1000 : value;
}

function memoryBytes(raw: unknown): number | null {
  const text = typeof raw === "number" ? String(raw) : raw;
  if (typeof text !== "string") return null;
  const match = /^(\d+(?:\.\d+)?)(k|M|G|Ki|Mi|Gi)?$/.exec(text.trim());
  if (!match) return null;
  return Number(match[1]) * MEMORY_UNITS[match[2] ?? ""]!;
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

interface AppSize {
  cpu: number;
  memoryBytes: number;
}

export function scoreSize(score: unknown): AppSize | null {
  const containers = record(record(score)?.containers);
  if (!containers) return null;
  let cpu = 0;
  let memory = 0;
  for (const container of Object.values(containers)) {
    const limits = record(record(record(container)?.resources)?.limits);
    const cores = cpuCores(limits?.cpu);
    const bytes = memoryBytes(limits?.memory);
    if (cores === null || bytes === null) return null;
    cpu += cores;
    memory += bytes;
  }
  return cpu > 0 && memory > 0 ? { cpu, memoryBytes: memory } : null;
}

export function formatAppSize(size: AppSize): string {
  const locale = intlLocale();
  const gigabytes = size.memoryBytes >= 1024 ** 3;
  const memory = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: gigabytes ? "gigabyte" : "megabyte",
    maximumFractionDigits: 1,
  }).format(size.memoryBytes / (gigabytes ? 1024 ** 3 : 1024 ** 2));
  const cpu = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  }).format(size.cpu);
  return t("appsSizeValue", { cpu, memory });
}
