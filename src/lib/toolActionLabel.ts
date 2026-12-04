import { type MessageKey, t } from "@/i18n";
import { parseToolName } from "@/lib/toolName";

const LABELS: Record<string, MessageKey> = {
  Bash: "chatToolActionBash",
  Write: "chatToolActionWrite",
  Edit: "chatToolActionEdit",
  NotebookEdit: "chatToolActionNotebookEdit",
  Read: "chatToolActionRead",
  Glob: "chatToolActionGlob",
  Grep: "chatToolActionGrep",
  WebFetch: "chatToolActionWebFetch",
  WebSearch: "chatToolActionWebSearch",
  Task: "chatToolActionTask",
  // Claude Code 2.1 renamed Task to Agent; both delegate to a role.
  Agent: "chatToolActionTask",
  login: "chatToolActionLogin",
  run_recipe: "chatToolActionRunRecipe",
  browser_batch: "chatToolActionBrowserBatch",
  browser_click: "chatToolActionBrowserClick",
  browser_hover: "chatToolActionBrowserHover",
  browser_drag: "chatToolActionBrowserDrag",
  browser_type: "chatToolActionBrowserType",
  browser_press_key: "chatToolActionBrowserPressKey",
  browser_fill_form: "chatToolActionBrowserFillForm",
  browser_select_option: "chatToolActionBrowserSelectOption",
  browser_file_upload: "chatToolActionBrowserFileUpload",
  browser_drop: "chatToolActionBrowserDrop",
  browser_evaluate: "chatToolActionBrowserEvaluate",
  browser_handle_dialog: "chatToolActionBrowserHandleDialog",
  browser_emulate_media: "chatToolActionBrowserEmulateMedia",
  browser_tabs: "chatToolActionBrowserTabs",
  propose_schedule: "chatToolActionProposeSchedule",
  propose_provider: "chatToolActionProposeProvider",
  push_app_release: "chatToolActionPushAppRelease",
  deploy_app: "chatToolActionDeployApp",
  list_apps: "chatToolActionListApps",
  app_releases: "chatToolActionAppReleases",
  rollback_app: "chatToolActionRollbackApp",
  set_app_access: "chatToolActionSetAppAccess",
  stop_app: "chatToolActionStopApp",
  start_app: "chatToolActionStartApp",
  delete_app: "chatToolActionDeleteApp",
  app_pass: "chatToolActionAppPass",
  show_app: "chatToolActionShowApp",
};

export function bareToolName(toolName: string): string {
  return parseToolName(toolName)?.tool ?? toolName;
}

export function toolActionLabel(toolName: string): string {
  return t(
    LABELS[toolName] ??
      LABELS[bareToolName(toolName)] ??
      "chatToolActionUnknown",
  );
}
