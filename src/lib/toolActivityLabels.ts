import { t, type MessageKey } from "@/i18n";
import { roleCallFromArgs } from "@/lib/roleDelegation";
import { parseToolName } from "@/lib/toolName";

type Args = Record<string, unknown>;

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function basename(path: string): string {
  return path.split("/").filter(Boolean).pop() ?? path;
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function str(args: Args, key: string): string | undefined {
  const value = args[key];
  return typeof value === "string" ? value : undefined;
}

const CORE_LABELS: Record<string, (args: Args) => string> = {
  Bash: () => t("chatActivityRunningCommand"),
  Read: (a) => {
    const path = str(a, "file_path");
    return path
      ? t("chatActivityReadingName", { name: basename(path) })
      : t("chatActivityReadingFile");
  },
  Write: (a) => {
    const path = str(a, "file_path");
    return path
      ? t("chatActivityWritingName", { name: basename(path) })
      : t("chatActivityWritingFile");
  },
  Edit: (a) => {
    const path = str(a, "file_path");
    return path
      ? t("chatActivityEditingName", { name: basename(path) })
      : t("chatActivityEditingFile");
  },
  MultiEdit: (a) => {
    const path = str(a, "file_path");
    return path
      ? t("chatActivityEditingName", { name: basename(path) })
      : t("chatActivityEditingFile");
  },
  NotebookEdit: () => t("chatActivityEditingNotebook"),
  Grep: (a) => {
    const pattern = str(a, "pattern");
    return pattern
      ? t("chatActivitySearchingFor", { pattern: truncate(pattern, 28) })
      : t("chatActivitySearchingFiles");
  },
  Glob: () => t("chatActivityLookingForFiles"),
  WebSearch: (a) => {
    const query = str(a, "query");
    return query
      ? t("chatActivitySearchingWebFor", { query: truncate(query, 28) })
      : t("chatActivitySearchingWeb");
  },
  WebFetch: (a) => {
    const url = str(a, "url");
    return url
      ? t("chatActivityReadingName", { name: hostname(url) })
      : t("chatActivityReadingWebPage");
  },
  TodoWrite: () => t("chatActivityUpdatingTaskList"),
  Agent: (a) =>
    t("chatActivityHandingOffTo", { role: roleCallFromArgs(a).role }),
  Task: (a) =>
    t("chatActivityHandingOffTo", { role: roleCallFromArgs(a).role }),
};

const TAB_ACTION_LABELS: Record<string, MessageKey> = {
  list: "chatActivityCheckingTabs",
  new: "chatActivityOpeningTab",
  close: "chatActivityClosingTab",
  select: "chatActivitySwitchingTabs",
};

const MCP_TOOL_LABELS: Record<string, (args: Args) => string> = {
  browser_batch: (a) => {
    const actions = a.actions;
    const n = Array.isArray(actions) ? actions.length : 0;
    if (!n) return t("chatActivityRunningBrowserSteps");
    return t(
      n === 1
        ? "chatActivityRunningBrowserStepCount_one"
        : "chatActivityRunningBrowserStepCount_other",
      { n },
    );
  },
  login: () => t("chatActivitySigningIn"),
  run_recipe: () => t("chatActivityRunningRecipe"),
  browser_navigate: (a) => {
    const url = str(a, "url");
    return url
      ? t("chatActivityOpeningHost", { host: hostname(url) })
      : t("chatActivityOpeningPage");
  },
  browser_navigate_back: () => t("chatActivityGoingBack"),
  browser_snapshot: () => t("chatActivityReadingPage"),
  browser_find: (a) => {
    const query = str(a, "text") ?? str(a, "regex");
    return query
      ? t("chatActivityLookingForOnPage", { query: truncate(query, 28) })
      : t("chatActivityLookingForSomething");
  },
  browser_take_screenshot: () => t("chatActivityTakingScreenshot"),
  browser_click: () => t("chatActivityClicking"),
  browser_hover: () => t("chatActivityHovering"),
  browser_drag: () => t("chatActivityDragging"),
  browser_type: (a) => {
    const text = str(a, "text");
    return text
      ? t("chatActivityTypingText", { text: truncate(text, 24) })
      : t("chatActivityTypingIntoPage");
  },
  browser_press_key: () => t("chatActivityPressingKey"),
  browser_fill_form: (a) => {
    const n = Array.isArray(a.fields) ? a.fields.length : 0;
    return n > 1
      ? t("chatActivityFillingFields", { n })
      : t("chatActivityFillingField");
  },
  browser_select_option: () => t("chatActivityChoosingOption"),
  browser_wait_for: () => t("chatActivityWaitingForPage"),
  browser_tabs: (a) =>
    t(
      TAB_ACTION_LABELS[str(a, "action") ?? ""] ??
        "chatActivityWorkingWithTabs",
    ),
  browser_console_messages: () => t("chatActivityReadingConsole"),
  browser_network_requests: () => t("chatActivityReadingNetwork"),
  browser_network_request: () => t("chatActivityReadingNetwork"),
  browser_file_upload: () => t("chatActivityAttachingFile"),
  browser_drop: () => t("chatActivityDroppingFile"),
  browser_evaluate: () => t("chatActivityRunningScript"),
  browser_resize: () => t("chatActivityResizingBrowser"),
  browser_handle_dialog: (a) =>
    a.accept === true
      ? t("chatActivityAcceptingPopup")
      : t("chatActivityDismissingPopup"),
  browser_emulate_media: () => t("chatActivityChangingPageLook"),
  ask_for_help: () => t("chatActivityWaitingForYou"),
  propose_schedule: () => t("chatActivityProposingSchedule"),
  propose_provider: () => t("chatActivityProposingKoral"),
  push_app_release: () => t("chatActivityPackagingApp"),
  deploy_app: () => t("chatActivityPublishingApp"),
  list_apps: () => t("chatActivityCheckingApps"),
  app_releases: () => t("chatActivityCheckingApps"),
  rollback_app: () => t("chatActivityRollingBackApp"),
  set_app_access: () => t("chatActivityChangingAppAccess"),
  stop_app: () => t("chatActivityStoppingApp"),
  start_app: () => t("chatActivityStartingApp"),
  delete_app: () => t("chatActivityDeletingApp"),
  app_pass: () => t("chatActivityOpeningApp"),
  show_app: () => t("chatActivityShowingApp"),
};

export function describeToolCall(toolName: string, args: Args): string {
  const core = CORE_LABELS[toolName];
  if (core) return core(args);

  const segment = parseToolName(toolName)?.tool;
  const mcp = segment ? MCP_TOOL_LABELS[segment] : undefined;
  if (mcp) return mcp(args);

  return t("chatActivityWorkingOnIt");
}
