import { bareToolName } from "@/lib/toolActionLabel";

const PREFERRED_FIELDS_BY_TOOL: Record<string, readonly string[]> = {
  Read: ["file_path"],
  Write: ["file_path"],
  Edit: ["file_path"],
  NotebookEdit: ["notebook_path"],
  Bash: ["command"],
  Grep: ["pattern"],
  Glob: ["pattern"],
  WebFetch: ["url"],
  WebSearch: ["query"],
  Task: ["description"],
  Agent: ["description"],
  login: ["portal_id"],
  run_recipe: ["path"],
  browser_click: ["element", "target"],
  browser_hover: ["element", "target"],
  browser_drag: ["startElement", "startTarget"],
  browser_type: ["element", "text", "target"],
  browser_press_key: ["key"],
  browser_select_option: ["element", "target"],
  browser_drop: ["element", "target"],
  browser_evaluate: ["element", "function"],
  browser_tabs: ["url", "action"],
};

function batchStepName(item: unknown): string {
  if (typeof item !== "object" || item === null) return "?";
  const { name } = item as { name?: unknown };
  const bare = typeof name === "string" ? bareToolName(name) : "?";
  return bare.replace(/^browser_/, "");
}

function summarizeBatch(input: Record<string, unknown>): string {
  const actions = input.actions;
  if (!Array.isArray(actions) || actions.length === 0) return "";
  const noun = actions.length === 1 ? "step" : "steps";
  return `${actions.length} ${noun}: ${actions.map(batchStepName).join(", ")}`;
}

function basename(path: string): string {
  return path.split("/").filter(Boolean).pop() ?? path;
}

function stringsOf(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string" && v !== "")
    : [];
}

function fieldNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((field) => {
    if (typeof field !== "object" || field === null) return [];
    const { name } = field as { name?: unknown };
    return typeof name === "string" && name ? [name] : [];
  });
}

const SUMMARIES_FROM_LISTS: Record<
  string,
  (input: Record<string, unknown>) => string
> = {
  browser_batch: summarizeBatch,
  browser_file_upload: (input) =>
    stringsOf(input.paths).map(basename).join(", "),
  browser_fill_form: (input) => {
    const names = fieldNames(input.fields);
    if (!names.length) return "";
    const noun = names.length === 1 ? "field" : "fields";
    return `${names.length} ${noun}: ${names.join(", ")}`;
  },
  browser_handle_dialog: (input) => {
    if (typeof input.accept !== "boolean") return "";
    const prompt =
      typeof input.promptText === "string" && input.promptText
        ? `: ${input.promptText}`
        : "";
    return input.accept ? `accept${prompt}` : "dismiss";
  },
};

const FALLBACK_FIELDS = [
  "command",
  "file_path",
  "path",
  "pattern",
  "query",
  "url",
  "old_string",
  "description",
  "prompt",
  "label",
  "element",
  "portal_id",
] as const;

export function summarizeToolInput(
  toolName: string,
  input: Record<string, unknown>,
): string {
  const fromList = SUMMARIES_FROM_LISTS[bareToolName(toolName)]?.(input);
  if (fromList) return truncate(fromList, 100);
  const preferred =
    PREFERRED_FIELDS_BY_TOOL[toolName] ??
    PREFERRED_FIELDS_BY_TOOL[bareToolName(toolName)] ??
    [];
  for (const key of preferred) {
    const v = input[key];
    if (typeof v === "string" && v.length) {
      return truncate(collapseWhitespace(v), 100);
    }
  }
  for (const key of FALLBACK_FIELDS) {
    const v = input[key];
    if (typeof v === "string" && v.length) {
      return truncate(collapseWhitespace(v), 100);
    }
  }
  try {
    return truncate(JSON.stringify(input), 100);
  } catch {
    return "";
  }
}

function collapseWhitespace(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function truncate(s: string, n: number): string {
  return s.length <= n ? s : s.slice(0, n - 1) + "…";
}
