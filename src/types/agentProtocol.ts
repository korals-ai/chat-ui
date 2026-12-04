export type ContentBlock =
  | TextBlock
  | ToolUseBlock
  | ToolResultBlock
  | ThinkingBlock;

interface TextBlock {
  type: "text";
  text: string;
}

interface ToolUseBlock {
  type: "tool_use";
  id: string;
  name: string;
  /** An MCP tool's server and the server's own name for the tool, whichever
   * shape `name` has (the workspace's roster.ParseTool); absent for the CLI's
   * own tools (Bash, Read, …). */
  server?: string;
  tool?: string;
  input: Record<string, unknown>;
}

interface ToolResultBlock {
  type: "tool_result";
  tool_use_id: string;
  content: string | Array<{ type: string; text?: string }>;
  is_error?: boolean;
}

interface ThinkingBlock {
  type: "thinking";
  thinking: string;
}

export type PermissionDecision =
  | {
      behavior: "allow";
      updatedInput: Record<string, unknown>;
      remember?: boolean;
    }
  | { behavior: "deny"; message: string; interrupt?: boolean };

export interface PermissionRequest {
  request_id: string;
  tool_use_id: string;
  tool_name: string;
  /** As on a tool_use block: an MCP tool's server and own tool name. */
  server?: string;
  tool?: string;
  input: Record<string, unknown>;
  description?: string;
  title?: string;
}
