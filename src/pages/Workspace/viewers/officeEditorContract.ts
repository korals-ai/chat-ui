import type { EditorSession } from "@/lib/api";

const OFFICE_EXTENSIONS = [
  ".docx",
  ".doc",
  ".odt",
  ".rtf",
  ".xlsx",
  ".xlsm",
  ".xls",
  ".ods",
  ".pptx",
  ".ppt",
  ".odp",
] as const;

export function isOfficePath(name: string): boolean {
  const lower = name.toLowerCase();
  return OFFICE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

type OfficeKind = "Text" | "Spreadsheet" | "Presentation";

export function officeKind(name: string): OfficeKind {
  const lower = name.toLowerCase();
  if (/\.(xlsx|xlsm|xls|ods)$/.test(lower)) return "Spreadsheet";
  if (/\.(pptx|ppt|odp)$/.test(lower)) return "Presentation";
  return "Text";
}

export const COMPACT_PANE_WIDTH = 1000;

export function uiDefaults(kind: OfficeKind, paneWidth: number): string {
  const parts = [`${kind}Sidebar=false`];
  if (paneWidth < COMPACT_PANE_WIDTH) {
    parts.push("UIMode=classic", `${kind}Statusbar=false`);
    if (kind === "Text") parts.push("TextRuler=false");
  } else {
    parts.push("UIMode=notebookbar");
  }
  return parts.join(";");
}

export function editorUrl(session: EditorSession, defaults: string): string {
  return `${session.action_url}&ui_defaults=${encodeURIComponent(defaults)}`;
}

interface EditorMessage {
  MessageId: string;
  Values?: { Status?: string; Modified?: boolean; success?: boolean };
}

export function parseEditorMessage(data: unknown): EditorMessage | null {
  if (typeof data !== "string") return null;
  try {
    const m = JSON.parse(data) as unknown;
    if (m && typeof m === "object" && "MessageId" in m)
      return m as EditorMessage;
  } catch {
    // Not one of the editor's JSON frames.
  }
  return null;
}
