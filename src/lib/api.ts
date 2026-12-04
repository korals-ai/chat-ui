import type {
  Chat,
  ChatContentHit,
  CompanyMember,
  FileNode,
  FilePermissions,
  FileSearchResult,
  FolderListing,
  ModelOption,
  Visibility,
} from "@/types";

import { getActiveTenantId } from "@/auth/activeTenant";
import { t, type MessageKey } from "@/i18n";
import { folderWirePath } from "@/lib/folderPath";
import { apiBaseUrl } from "@/lib/runtimeConfig";

export function apiRoot(): string {
  return `${apiBaseUrl()}/api`;
}

export function readMtimeHeader(headers: Headers): number {
  return Number(headers.get("X-Workspace-Mtime") ?? NaN);
}

let _tokenGetter: () => string | null = () => null;

let _tokenReadyResolve: (() => void) | null = null;
let _tokenReady: Promise<void> = new Promise((res) => {
  _tokenReadyResolve = res;
});

export function setApiTokenGetter(getter: () => string | null) {
  _tokenGetter = getter;
  if (getter()) {
    _tokenReadyResolve?.();
    _tokenReadyResolve = null;
  } else if (!_tokenReadyResolve) {
    _tokenReady = new Promise((res) => {
      _tokenReadyResolve = res;
    });
  }
}

async function waitForToken(timeoutMs = 10_000): Promise<void> {
  if (_tokenGetter()) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    _tokenReady,
    new Promise<void>((res) => {
      timer = setTimeout(res, timeoutMs);
    }),
  ]);
  if (timer) clearTimeout(timer);
}

function requestHeaders(): Record<string, string> {
  const h: Record<string, string> = {};
  const t = _tokenGetter();
  if (t) h.Authorization = `Bearer ${t}`;
  const tenant = getActiveTenantId();
  if (tenant) h["X-Tenant-Id"] = tenant;
  return h;
}

export class WorkspaceWarmingError extends Error {
  constructor() {
    super("workspace warming up");
    this.name = "WorkspaceWarmingError";
  }
}

// The platform answered 503 platform_unavailable: identity or its database is
// down for a few seconds. It rides the warming path (retried for as long as it
// lasts) but waits as long as the answer's Retry-After says.
export class PlatformUnavailableError extends WorkspaceWarmingError {
  readonly retryAfterMs: number;

  constructor(retryAfterMs: number) {
    super();
    this.name = "PlatformUnavailableError";
    this.retryAfterMs = retryAfterMs;
  }
}

const WARMING_RETRY_DELAY_MS = 2_000;
const PLATFORM_RETRY_AFTER_DEFAULT_S = 5;

export function retryWhileWarming(count: number, error: unknown): boolean {
  return error instanceof WorkspaceWarmingError || count < 3;
}

export function retryDelayWhileWarming(count: number, error: unknown): number {
  if (error instanceof PlatformUnavailableError) return error.retryAfterMs;
  return error instanceof WorkspaceWarmingError
    ? WARMING_RETRY_DELAY_MS
    : Math.min(1000 * 2 ** count, 30_000);
}

async function throwIfWarming(response: Response): Promise<void> {
  if (response.status !== 503) return;
  try {
    const body: unknown = await response.clone().json();
    const state = (body as { state?: unknown } | null)?.state;
    if (state === "warming_up") throw new WorkspaceWarmingError();
    if (state === "platform_unavailable") {
      const seconds =
        Number(response.headers.get("Retry-After")) ||
        PLATFORM_RETRY_AFTER_DEFAULT_S;
      throw new PlatformUnavailableError(seconds * 1000);
    }
  } catch (err) {
    if (err instanceof WorkspaceWarmingError) throw err;
  }
}

export class WorkspaceParkedError extends Error {
  constructor() {
    super("workspace parked");
    this.name = "WorkspaceParkedError";
  }
}

type ChatWriteRefusal = "owner_only" | "not_authorized";

const CHAT_WRITE_REFUSED_MESSAGE: Record<ChatWriteRefusal, MessageKey> = {
  owner_only: "chatRefusedOwnerOnly",
  not_authorized: "chatRefusedNotAuthorized",
};

export class ChatWriteRefusedError extends Error {
  readonly refusal: ChatWriteRefusal;

  constructor(refusal: ChatWriteRefusal) {
    super(t(CHAT_WRITE_REFUSED_MESSAGE[refusal]));
    this.name = "ChatWriteRefusedError";
    this.refusal = refusal;
  }
}

export class HistoryCursorGoneError extends Error {
  constructor() {
    super("history cursor gone");
    this.name = "HistoryCursorGoneError";
  }
}

export interface EditorSession {
  file_id: string;
  access_token: string;
  access_token_ttl: number;
  action_url: string;
  post_message_origin: string;
}

/** One member's rating of one reply: 1 (worst) to 5 (best). */
export interface ReplyFeedback {
  message_id: string;
  rating: number;
  reason: string;
}

export interface ChatHistoryPage {
  events: unknown[];
  oldest_uuid: string | null;
  has_more: boolean;
}

async function send(path: string, init?: RequestInit): Promise<Response> {
  await waitForToken();
  return fetch(`${apiRoot()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...requestHeaders(),
      ...init?.headers,
    },
  });
}

// "<status> <text>", then the server's own string detail when it sent one
// (e.g. why a write onto a platform skill was refused).
async function httpError(response: Response): Promise<Error> {
  const head = `${response.status} ${response.statusText}`;
  try {
    const body: unknown = await response.clone().json();
    const detail =
      typeof body === "object" && body !== null
        ? (body as { detail?: unknown }).detail
        : undefined;
    return new Error(typeof detail === "string" ? `${head}: ${detail}` : head);
  } catch {
    return new Error(head);
  }
}

// The workspace refused a write because its target path is taken. httpError
// starts the message with the status ("409 Conflict: …"); a 409 elsewhere in
// it (a path, a detail) is not the status.
export function isConflictError(err: unknown): boolean {
  return err instanceof Error && /^409\b/.test(err.message);
}

async function parsed<T>(response: Response): Promise<T> {
  if (!response.ok) throw await httpError(response);
  if (response.status === 204) return undefined as T;
  return response.json();
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await send(path, init);
  if (init?.method === undefined) await throwIfWarming(response);
  return parsed<T>(response);
}

async function chatWriteRefusal(response: Response): Promise<ChatWriteRefusal> {
  try {
    const body: unknown = await response.clone().json();
    const detail =
      typeof body === "object" && body !== null
        ? (body as { detail?: unknown }).detail
        : null;
    const error =
      typeof detail === "object" && detail !== null
        ? (detail as { error?: unknown }).error
        : null;
    return error === "owner_only" ? "owner_only" : "not_authorized";
  } catch {
    return "not_authorized";
  }
}

async function chatWriteReq<T>(path: string, init: RequestInit): Promise<T> {
  const response = await send(path, init);
  if (response.status === 403)
    throw new ChatWriteRefusedError(await chatWriteRefusal(response));
  return parsed<T>(response);
}

const BACKGROUND_INTENT_HEADER = "X-Workspace-Intent";
const BACKGROUND_INTENT_VALUE = "auto";

async function isParkedAnswer(response: Response): Promise<boolean> {
  if (response.status !== 503) return false;
  try {
    const body: unknown = await response.clone().json();
    return (
      typeof body === "object" &&
      body !== null &&
      (body as { state?: unknown }).state === "parked"
    );
  } catch {
    return false;
  }
}

async function backgroundFetch(path: string): Promise<Response> {
  await waitForToken();
  const response = await fetch(`${apiRoot()}${path}`, {
    headers: {
      ...requestHeaders(),
      [BACKGROUND_INTENT_HEADER]: BACKGROUND_INTENT_VALUE,
    },
    cache: "no-store",
  });
  if (await isParkedAnswer(response)) throw new WorkspaceParkedError();
  return response;
}

async function uploadFormWithHeaders<T>(
  path: string,
  form: FormData,
  extraHeaders: Record<string, string> = {},
): Promise<{ body: T; headers: Headers }> {
  await waitForToken();
  const response = await fetch(`${apiRoot()}${path}`, {
    method: "POST",
    body: form,
    headers: { ...requestHeaders(), ...extraHeaders },
  });
  if (!response.ok) throw await httpError(response);
  return { body: await response.json(), headers: response.headers };
}

export interface UploadFile {
  file: File;
  path: string;
}

interface UploadResponse {
  written: FileNode[];
  skipped: string[];
  duplicates: Record<string, string[]>;
}

/** The workspace's answer for a server-made preview (`GET /files/preview`). */
export interface PreviewAnswer {
  state: "ready" | "working" | "failed" | "busy";
  kind: string;
  key?: string;
  entry?: string;
  error?: string;
}

/** `answer` is null when this server makes no preview of the file: an older
 * workspace, a file the member cannot read, or a type with none. */
export interface PreviewStatus {
  answer: PreviewAnswer | null;
  retryAfterMs: number;
}

function folderListingPath(folder: string): string {
  return `/files?path=${encodeURIComponent(folderWirePath(folder))}`;
}

// A listing of another shape (an older workspace answering the whole tree
// as a bare array) fails loudly rather than showing a wrong tree.
function checkedListing(body: unknown): FolderListing {
  const listing = body as Partial<FolderListing> | null;
  if (
    typeof listing !== "object" ||
    listing === null ||
    Array.isArray(listing) ||
    !Array.isArray(listing.entries) ||
    typeof listing.total !== "number" ||
    typeof listing.truncated !== "boolean"
  )
    throw new Error("unexpected files listing: not a one-folder listing");
  return listing as FolderListing;
}

function checkedSearch(body: unknown): FileSearchResult {
  const result = body as Partial<FileSearchResult> | null;
  if (
    typeof result !== "object" ||
    result === null ||
    !Array.isArray(result.entries) ||
    typeof result.truncated !== "boolean"
  )
    throw new Error("unexpected files search answer");
  return result as FileSearchResult;
}

async function backgroundJSON(path: string): Promise<unknown> {
  const response = await backgroundFetch(path);
  await throwIfWarming(response);
  if (!response.ok) throw await httpError(response);
  return response.json();
}

export const api = {
  /** One folder's entries ("" is the files root); no child is read. */
  listFolder: async (folder: string): Promise<FolderListing> =>
    checkedListing(await req<unknown>(folderListingPath(folder))),
  listFolderInBackground: async (folder: string): Promise<FolderListing> =>
    checkedListing(await backgroundJSON(folderListingPath(folder))),
  /** The bounded search for names across the tree. */
  searchFiles: async (q: string, limit: number): Promise<FileSearchResult> =>
    checkedSearch(
      await req<unknown>(
        `/files/search?q=${encodeURIComponent(q)}&limit=${limit}`,
      ),
    ),
  /** The same, in the background so it never wakes a parked workspace. */
  searchFilesInBackground: async (
    q: string,
    limit: number,
  ): Promise<FileSearchResult> =>
    checkedSearch(
      await backgroundJSON(
        `/files/search?q=${encodeURIComponent(q)}&limit=${limit}`,
      ),
    ),
  prewarmWorkspace: (
    trigger: "visible_input" | "post_idle_input" | "app_open",
  ) =>
    req<{ outcome: string }>("/workspace/prewarm", {
      method: "POST",
      body: JSON.stringify({ trigger }),
    }),
  uploadFiles: async (
    uploads: UploadFile[],
    opts?: { overwrite?: boolean; ifMtime?: number },
  ): Promise<UploadResponse> => {
    const form = new FormData();
    for (const u of uploads) {
      form.append("files", u.file);
      form.append("paths", u.path);
    }
    const extraHeaders: Record<string, string> = {};
    if (opts?.overwrite) extraHeaders["X-Workspace-Overwrite"] = "1";
    if (opts?.ifMtime !== undefined) {
      extraHeaders["X-Workspace-If-Mtime"] = opts.ifMtime.toFixed(6);
    }
    const { body } = await uploadFormWithHeaders<{
      written: FileNode[];
      skipped: string[];
      duplicates?: Record<string, string[]>;
    }>("/files", form, extraHeaders);
    return { ...body, duplicates: body.duplicates ?? {} };
  },
  deleteFile: (path: string) =>
    req<void>(`/files?path=${encodeURIComponent(path)}`, { method: "DELETE" }),
  getFilePermissions: (path: string) =>
    req<FilePermissions>(`/files/permissions?path=${encodeURIComponent(path)}`),
  getFileSharers: (path: string) =>
    req<{ path: string; sharers: string[] }>(
      `/files/sharers?path=${encodeURIComponent(path)}`,
    ),
  listCompanyMembers: () => req<CompanyMember[]>("/tenants/members"),
  setFilePermissions: (body: { path: string; visibility: Visibility }) =>
    req<FilePermissions>("/files/permissions", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  fileContentUrl: (path: string) =>
    `${apiRoot()}/files/content?path=${encodeURIComponent(path)}`,
  previewStatus: async (path: string): Promise<PreviewStatus> => {
    await waitForToken();
    const res = await fetch(
      `${apiRoot()}/files/preview?path=${encodeURIComponent(path)}`,
      { headers: { ...requestHeaders() }, cache: "no-store" },
    );
    const retryAfterMs = 1000 * (Number(res.headers.get("Retry-After")) || 2);
    if (res.status !== 200 && res.status !== 202 && res.status !== 503)
      return { answer: null, retryAfterMs };
    const body = (await res.json().catch(() => null)) as PreviewAnswer | null;
    if (body && typeof body.state === "string")
      return { answer: body, retryAfterMs };
    // A 503 with no state is a workspace still warming: ask again. Any other
    // answer this client cannot read is no preview, never an endless wait.
    return res.status === 503
      ? { answer: { state: "working", kind: "" }, retryAfterMs }
      : { answer: null, retryAfterMs };
  },
  previewFileUrl: (key: string, name: string) =>
    `${apiRoot()}/files/preview/${encodeURIComponent(key)}/${encodeURIComponent(name)}`,
  fetchPreviewFile: async (key: string, name: string): Promise<Blob> => {
    await waitForToken();
    const res = await fetch(api.previewFileUrl(key, name), {
      headers: { ...requestHeaders() },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.blob();
  },
  authHeaders: (): Record<string, string> => requestHeaders(),
  fetchFileContent: async (path: string): Promise<Response> => {
    await waitForToken();
    const res = await fetch(
      `${apiRoot()}/files/content?path=${encodeURIComponent(path)}`,
      { headers: { ...requestHeaders() }, cache: "no-store" },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  },
  fetchFileContentInBackground: async (path: string): Promise<Response> => {
    const res = await backgroundFetch(
      `/files/content?path=${encodeURIComponent(path)}`,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  },
  saveFileContent: async (
    path: string,
    body: string | ArrayBuffer | Uint8Array,
    ifMtime?: number,
  ): Promise<{ mtime: number }> => {
    await waitForToken();
    const headers: Record<string, string> = {
      ...requestHeaders(),
      "Content-Type": "application/octet-stream",
    };
    if (ifMtime != null) {
      headers["X-Workspace-If-Mtime"] = ifMtime.toFixed(6);
    }
    const res = await fetch(
      `${apiRoot()}/files/content?path=${encodeURIComponent(path)}`,
      { method: "PUT", headers, body: body as BodyInit },
    );
    if (res.status === 412) {
      const currentMtime = readMtimeHeader(res.headers);
      const err = new Error("file changed on disk") as Error & {
        code: "STALE";
        currentMtime: number;
      };
      err.code = "STALE";
      err.currentMtime = currentMtime;
      throw err;
    }
    if (res.status === 500) {
      throw new Error(t("filesSaveNotChanged"));
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { mtime: readMtimeHeader(res.headers) };
  },

  createEditorSession: (path: string): Promise<EditorSession> =>
    req("/files/editor-session", {
      method: "POST",
      body: JSON.stringify({ path }),
    }),

  createFolder: (path: string) =>
    req<{ path: string }>("/folders", {
      method: "POST",
      body: JSON.stringify({ path }),
    }),
  movePath: (from_path: string, to_path: string) =>
    req<{ from: string; to: string }>("/folders/rename", {
      method: "POST",
      body: JSON.stringify({ from_path, to_path }),
    }),
  deleteFolder: (path: string) =>
    req<{ deleted: number; path: string }>("/folders", {
      method: "DELETE",
      body: JSON.stringify({ path }),
    }),
  getFolderColors: () => req<Record<string, string>>("/folders/colors"),
  setFolderColor: (path: string, color: string) =>
    req<Record<string, string>>("/folders/colors", {
      method: "PUT",
      body: JSON.stringify({ path, color }),
    }),
  getPins: () => req<string[]>("/folders/pins"),
  setPin: (path: string, pinned: boolean) =>
    req<string[]>("/folders/pins", {
      method: "PUT",
      body: JSON.stringify({ path, pinned }),
    }),
  createEmptyFile: async (path: string): Promise<FileNode> => {
    const form = new FormData();
    form.append("files", new File([], path.split("/").pop() ?? path));
    form.append("paths", path);
    const { body } = await uploadFormWithHeaders<{
      written: FileNode[];
      skipped: string[];
    }>("/files", form);
    const written = body.written[0];
    if (body.skipped.length > 0 || written === undefined) {
      const err = new Error("exists") as Error & { code: "EXISTS" };
      err.code = "EXISTS";
      throw err;
    }
    return written;
  },

  listChats: async (): Promise<Chat[]> => {
    await waitForToken();
    const response = await fetch(`${apiRoot()}/chats`, {
      headers: requestHeaders(),
    });
    await throwIfWarming(response);
    if (!response.ok)
      throw new Error(`${response.status} ${response.statusText}`);
    return response.json();
  },
  listChatsInBackground: async (): Promise<Chat[]> => {
    const response = await backgroundFetch("/chats");
    await throwIfWarming(response);
    if (!response.ok)
      throw new Error(`${response.status} ${response.statusText}`);
    return response.json();
  },
  listModels: () => req<ModelOption[]>("/chats/models"),
  getChatHistory: async (
    chatId: string,
    before: string,
    limit: number,
  ): Promise<ChatHistoryPage> => {
    await waitForToken();
    const response = await fetch(
      `${apiRoot()}/chats/${chatId}/history?before=${encodeURIComponent(before)}&limit=${limit}`,
      { headers: requestHeaders() },
    );
    if (response.status === 410) throw new HistoryCursorGoneError();
    if (!response.ok)
      throw new Error(`${response.status} ${response.statusText}`);
    return response.json();
  },
  searchChatContent: async (query: string): Promise<ChatContentHit[]> => {
    const q = query.trim();
    if (!q) return [];
    await waitForToken();
    const response = await fetch(
      `${apiRoot()}/chats/search?q=${encodeURIComponent(q)}`,
      { headers: requestHeaders() },
    );
    if (!response.ok) return [];
    return response.json();
  },
  createChat: (body: {
    id: string;
    name: string;
    model: string;
    extended_thinking: boolean;
    memory_enabled?: boolean;
    visibility: Visibility;
    // The agent role the chat runs as; left out for the default assistant.
    // Fixed at create: no PATCH changes it.
    agent?: string;
  }) => req<Chat>("/chats", { method: "POST", body: JSON.stringify(body) }),
  getChat: (id: string) => req<Chat>(`/chats/${id}`),
  // Renews an open chat socket's sign-in: the edge re-runs its check on
  // this bearer and the pod answers the jti of the bind pushed for it. The
  // token is passed, not read from the getter, because the rotation that
  // calls this may land before the getter learns the new token.
  reauthChat: (id: string, accessToken: string) =>
    req<{ jti: string }>(`/chats/${id}/reauth`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
  updateChat: (
    id: string,
    patch: Partial<{
      name: string;
      model: string;
      extended_thinking: boolean;
      memory_enabled: boolean;
      pinned: boolean;
    }>,
  ) =>
    chatWriteReq<Chat>(`/chats/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  deleteChat: (id: string) =>
    chatWriteReq<void>(`/chats/${id}`, { method: "DELETE" }),
  // The caller's own ratings of a chat's replies, by the entry id of the
  // prompt each reply answered.
  getChatFeedback: (id: string) =>
    req<{ feedback: ReplyFeedback[] }>(`/chats/${id}/feedback`),
  rateReply: (
    id: string,
    messageId: string,
    body: { rating: number; reason?: string },
  ) =>
    req<ReplyFeedback>(
      `/chats/${id}/feedback/${encodeURIComponent(messageId)}`,
      { method: "PUT", body: JSON.stringify(body) },
    ),
  sendChatMessage: (id: string, text: string) =>
    req<void>(`/chats/${id}/messages`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
  readChatEvents: (
    id: string,
    after?: string,
  ): Promise<{
    turn_running: boolean;
    events: Array<{
      type: string;
      content?: Array<{ type: string; text?: string }>;
      entry_id?: string;
    }>;
  }> =>
    req(
      `/chats/${id}/events${after ? `?after=${encodeURIComponent(after)}` : ""}`,
    ),
};
