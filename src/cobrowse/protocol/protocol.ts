import { parseToolName } from "@/lib/toolName";

interface BrowserFrame {
  type: "browser_frame";
  frame_id: number;
  data: string;
  w: number;
  h: number;
  deviceScale: number;
}

interface BrowserNav {
  type: "browser_nav";
  url: string;
  title: string;
  canGoBack: boolean;
  canGoForward: boolean;
}

interface BrowserAgentState {
  type: "browser_agent_state";
  state: "acting" | "paused" | "idle";
  lastActor: string | null;
  help: string | null;
}

export interface BrowserTabInfo {
  id: string;
  title: string;
  url: string;
  active: boolean;
}

interface BrowserTabs {
  type: "browser_tabs";
  tabs: BrowserTabInfo[];
}

interface BrowserCursor {
  type: "browser_cursor";
  cursor: string;
}

interface CoBrowseError {
  type: "error";
  code: string;
  message: string;
  fatal: boolean;
}

type CoBrowseServerFrame =
  | BrowserFrame
  | BrowserNav
  | BrowserAgentState
  | BrowserTabs
  | BrowserCursor
  | CoBrowseError;

export interface BrowserFrameAck {
  type: "browser_frame_ack";
  frame_id: number;
}

export interface BrowserInput {
  type: "browser_input";
  event: "mouse" | "key" | "wheel" | "paste";
  fields: Record<string, unknown>;
}

export const MAX_PASTE_CHARS = 100_000;

export interface BrowserControl {
  type: "browser_control";
  action: "pause_agent" | "resume_agent" | "takeover" | "release";
}

interface BrowserSwitchTab {
  type: "browser_switch_tab";
  tab_id: string;
}

interface BrowserCloseTab {
  type: "browser_close_tab";
  tab_id: string;
}

interface BrowserNewTab {
  type: "browser_new_tab";
}

interface BrowserNavigate {
  type: "browser_navigate";
  url: string;
}

interface BrowserEndSession {
  type: "browser_end_session";
}

export interface BrowserResize {
  type: "browser_resize";
  width: number;
  height: number;
}

export type CoBrowseClientFrame =
  | BrowserFrameAck
  | BrowserInput
  | BrowserControl
  | BrowserSwitchTab
  | BrowserCloseTab
  | BrowserNewTab
  | BrowserNavigate
  | BrowserEndSession
  | BrowserResize;

export function decodeServerFrame(raw: unknown): CoBrowseServerFrame | null {
  if (typeof raw !== "object" || raw === null) return null;
  const msg = raw as Record<string, unknown>;
  switch (msg.type) {
    case "browser_frame":
      if (typeof msg.data !== "string" || typeof msg.frame_id !== "number")
        return null;
      return {
        type: "browser_frame",
        frame_id: msg.frame_id,
        data: msg.data,
        w: typeof msg.w === "number" ? msg.w : 0,
        h: typeof msg.h === "number" ? msg.h : 0,
        deviceScale: typeof msg.deviceScale === "number" ? msg.deviceScale : 1,
      };
    case "browser_nav":
      return {
        type: "browser_nav",
        url: typeof msg.url === "string" ? msg.url : "",
        title: typeof msg.title === "string" ? msg.title : "",
        canGoBack: Boolean(msg.canGoBack),
        canGoForward: Boolean(msg.canGoForward),
      };
    case "browser_agent_state":
      return {
        type: "browser_agent_state",
        state:
          msg.state === "acting" || msg.state === "paused" ? msg.state : "idle",
        lastActor: typeof msg.lastActor === "string" ? msg.lastActor : null,
        help: typeof msg.help === "string" && msg.help.trim() ? msg.help : null,
      };
    case "browser_tabs":
      return {
        type: "browser_tabs",
        tabs: Array.isArray(msg.tabs)
          ? (msg.tabs as unknown[]).map((t) => {
              const o = (t ?? {}) as Record<string, unknown>;
              return {
                id: typeof o.id === "string" ? o.id : "",
                title: typeof o.title === "string" ? o.title : "",
                url: typeof o.url === "string" ? o.url : "",
                active: Boolean(o.active),
              };
            })
          : [],
      };
    case "browser_cursor":
      return {
        type: "browser_cursor",
        cursor: typeof msg.cursor === "string" ? msg.cursor : "",
      };
    case "error":
      return {
        type: "error",
        code: typeof msg.code === "string" ? msg.code : "error",
        message: typeof msg.message === "string" ? msg.message : "",
        fatal: Boolean(msg.fatal),
      };
    default:
      return null;
  }
}

export function isCoBrowseToolName(name: string): boolean {
  const parsed = parseToolName(name);
  return parsed !== null && parsed.platform && parsed.server === "browser";
}
