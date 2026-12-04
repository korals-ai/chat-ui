import type { components } from "@/api/generated/dispatcher";

export interface FileNode {
  path: string;
  name: string;
  is_dir: boolean;
  size: number;
  modified_at: number;
  can_edit?: boolean;
  owner_user_id?: string | null;
  visibility?: Visibility;
  sizeUnknown?: boolean;
  // A skill or agent role every chat already has: no member can change,
  // rename, move or delete it.
  read_only?: boolean;
}

export type Visibility = "team" | "private";

/** GET /api/files?path=: the entries directly in one folder, folders first,
 * at most 1000; `total` counts every entry the member may see there and
 * `truncated` says some were left out. */
export interface FolderListing {
  path: string;
  entries: FileNode[];
  total: number;
  truncated: boolean;
}

/** GET /api/files/search: matching paths across the tree from one bounded
 * walk; `truncated` says a name not found may still exist and a name found
 * once may not be the only one. */
export type FileSearchResult = components["schemas"]["FileSearchResult"];

export interface CompanyMember {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  avatar_kind?: string;
  avatar_color?: string | null;
  avatar_preset?: string | null;
}

export interface CompanyInvite {
  id: string;
  email: string;
  role: string;
  expires_at: string;
  created_at: string;
  expired: boolean;
}

export interface FilePermissions {
  path: string;
  owner_user_id: string | null;
  visibility: Visibility;
}

export interface Chat {
  id: string;
  name: string;
  model: string;
  extended_thinking: boolean;
  memory_enabled?: boolean;
  pinned?: boolean;
  visibility?: Visibility;
  owner_user_id?: string;
  schedule_id?: string;
  can_act?: boolean;
  // The agent role the chat runs as for its whole life (the role file's name
  // without `.md`); null, or absent from a pod on an older image, is the
  // default assistant. Read it with chatAgentName (hooks/useChatAgent.ts).
  agent?: string | null;
  created_at: number;
  modified_at: number;
  state?: "warming_up" | "ready" | "error" | "denied" | "deleted" | "not_found";
  detail?: string;
  can_share?: string[];
  recap?: string;
  is_auto_named?: boolean;
}

export interface ModelOption {
  id: string;
  label: string;
  max_context_tokens?: number;
  // Human label of the cheaper model used for this model's quick background tasks.
  small_model_label?: string | null;
}

export interface ChatContentHit {
  chat_id: string;
  snippet: string;
  match_count: number;
  modified_at: number;
}
