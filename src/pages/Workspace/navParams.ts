export const CHAT_PARAM = "chat";
export const FILE_PARAM = "file";
export const TABS_PARAM = "tabs";
export const VIEW_PARAM = "view";
export const SCHEDULE_PARAM = "schedule";
export const APP_PARAM = "app";
export const CONNECT_PARAM = "connect";
export const PORTAL_PARAM = "portal";

const WORKSPACE_VIEWS = [
  "scheduled",
  "apps",
  "permissions",
  "connections",
  "cli",
] as const;
export type WorkspaceView = (typeof WORKSPACE_VIEWS)[number];

function parseView(raw: string | null): WorkspaceView | null {
  return WORKSPACE_VIEWS.find((view) => view === raw) ?? null;
}

export interface WorkspaceNav {
  chatId: string | null;
  filePath: string | null;
  filePaths: string[];
  view: WorkspaceView | null;
  scheduleId: string | null;
  appSlug: string | null;
  connector: string | null;
  portal: string | null;
}

export function readNav(params: URLSearchParams): WorkspaceNav {
  return {
    chatId: params.get(CHAT_PARAM),
    filePath: params.get(FILE_PARAM),
    filePaths: parseTabsParam(params.get(TABS_PARAM)),
    view: parseView(params.get(VIEW_PARAM)),
    scheduleId: params.get(SCHEDULE_PARAM),
    appSlug: params.get(APP_PARAM),
    connector: params.get(CONNECT_PARAM),
    portal: params.get(PORTAL_PARAM),
  };
}

export function connectorNav(connector: string): Partial<WorkspaceNav> {
  return {
    view: "connections",
    connector,
    chatId: null,
    scheduleId: null,
    appSlug: null,
  };
}

export function writeNav(
  prev: URLSearchParams,
  updates: Partial<WorkspaceNav>,
): URLSearchParams {
  const next = new URLSearchParams(prev);
  applyParam(next, CHAT_PARAM, updates, "chatId");
  applyParam(next, FILE_PARAM, updates, "filePath");
  applyParam(next, VIEW_PARAM, updates, "view");
  applyParam(next, SCHEDULE_PARAM, updates, "scheduleId");
  applyParam(next, APP_PARAM, updates, "appSlug");
  if ("connector" in updates) {
    applyParam(next, CONNECT_PARAM, updates, "connector");
  } else if ("view" in updates) {
    next.delete(CONNECT_PARAM);
  }
  if ("portal" in updates) {
    applyParam(next, PORTAL_PARAM, updates, "portal");
  } else if ("view" in updates) {
    next.delete(PORTAL_PARAM);
  }
  if ("filePaths" in updates) {
    const paths = updates.filePaths ?? [];
    if (paths.length === 0) next.delete(TABS_PARAM);
    else next.set(TABS_PARAM, serializeTabsParam(paths));
  }
  return next;
}

function applyParam(
  params: URLSearchParams,
  key: string,
  updates: Partial<WorkspaceNav>,
  field:
    | "chatId"
    | "filePath"
    | "view"
    | "scheduleId"
    | "appSlug"
    | "connector"
    | "portal",
): void {
  if (!(field in updates)) return;
  const value = updates[field];
  if (value == null || value === "") params.delete(key);
  else params.set(key, value);
}

function serializeTabsParam(paths: string[]): string {
  return paths.map(encodeURIComponent).join(",");
}

function parseTabsParam(raw: string | null): string[] {
  if (!raw) return [];
  return raw.split(",").filter(Boolean).map(decodeURIComponent);
}
