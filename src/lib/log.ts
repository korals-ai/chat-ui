type LogLevel = "debug" | "info" | "warn" | "error" | "silent";

const ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100,
};

const CONSOLE_METHOD: Record<
  Exclude<LogLevel, "silent">,
  "debug" | "info" | "warn" | "error"
> = {
  debug: "debug",
  info: "info",
  warn: "warn",
  error: "error",
};

function isLevel(value: unknown): value is LogLevel {
  return typeof value === "string" && value in ORDER;
}

function initialLevel(): LogLevel {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has("debug")) return "debug";
    const stored = window.localStorage.getItem("logLevel");
    if (isLevel(stored)) return stored;
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]")
      return "debug";
  } catch {
    // No window / localStorage (non-browser bootstrap) — use the default.
  }
  return "warn";
}

let current: LogLevel = initialLevel();

export function setLogLevel(level: LogLevel): void {
  current = level;
  try {
    window.localStorage.setItem("logLevel", level);
  } catch {
    // ignore — in-memory level still applies
  }
}

function emit(level: Exclude<LogLevel, "silent">, ns: string, args: unknown[]) {
  if (ORDER[level] < ORDER[current]) return;
  const method = CONSOLE_METHOD[level];
  const [first, ...rest] = args;
  if (typeof first === "string") {
    console[method](`[${ns}] ${first}`, ...rest);
  } else {
    console[method](`[${ns}]`, ...args);
  }
}

interface Logger {
  debug: (...args: unknown[]) => void;
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
}

const cache = new Map<string, Logger>();

export function logger(namespace: string): Logger {
  const existing = cache.get(namespace);
  if (existing) return existing;
  const made: Logger = {
    debug: (...args) => emit("debug", namespace, args),
    info: (...args) => emit("info", namespace, args),
    warn: (...args) => emit("warn", namespace, args),
    error: (...args) => emit("error", namespace, args),
  };
  cache.set(namespace, made);
  return made;
}

try {
  (
    window as unknown as { __setLogLevel?: (l: LogLevel) => void }
  ).__setLogLevel = (l: LogLevel) => {
    if (isLevel(l)) setLogLevel(l);
  };
} catch {
  // no window — nothing to attach
}
