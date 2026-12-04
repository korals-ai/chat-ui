const MCP_PREFIX = "mcp__";
const SHARED_SERVER_PREFIX = "workspace-tool-";
// The one entry every gateway server once shared, before each got its own;
// old chats keep its names.
const LEGACY_GATEWAY_SERVER = "bifrost";
// What the platform adds to a remote server's gateway client name: "mcp_"
// before a slug starting with a digit, "_" and 8 hex digits of its record's
// id when another server holds the name.
const DIGIT_CLIENT_PREFIX = "mcp_";
const RECORD_SUFFIX = /_[0-9a-f]{8}$/;
const WHOLE_RECORD_SUFFIX = /^_[0-9a-f]{8}$/;

interface ParsedToolName {
  server: string;
  tool: string;
  /** A server the platform runs: reached through the gateway, or named
   * `workspace-tool-*`. Not a tenant's or a provider's own server. */
  platform: boolean;
}

// The gateway's client for a server: its name with "_" for "-", "mcp_"
// before a leading digit.
function defaultClient(server: string): string {
  const client = server.replace(/-/g, "_");
  return /^[0-9]/.test(client) ? DIGIT_CLIENT_PREFIX + client : client;
}

function isClientOf(client: string, server: string): boolean {
  const base = defaultClient(server);
  return (
    client === base ||
    (client.startsWith(base) &&
      WHOLE_RECORD_SUFFIX.test(client.slice(base.length)))
  );
}

// The server a client of the shared gateway entry names.
function serverOfClient(client: string): string {
  let name = client.replace(RECORD_SUFFIX, "");
  if (name.startsWith(DIGIT_CLIENT_PREFIX) && /^[0-9]/.test(name.slice(4))) {
    name = name.slice(DIGIT_CLIENT_PREFIX.length);
  }
  return name.replace(/_/g, "-");
}

// The CLI names a tool mcp__<server>__<tool>, in one of three shapes a chat
// may hold (the workspace's roster.ParseTool reads the same, and live frames
// carry its answer as `server` and `tool`):
// - now: one entry per gateway server, mcp__<server>__<client>-<tool>, the
//   gateway putting its client before every tool;
// - before that: mcp__bifrost__<client>-<tool>;
// - before that, and every server the CLI dials itself:
//   mcp__workspace-tool-<x>__<tool> or mcp__<slug>__<tool>.
// The client is dropped only when it is the server's, so a tool whose own
// name has a hyphen keeps it.
export function parseToolName(name: string): ParsedToolName | null {
  if (!name.startsWith(MCP_PREFIX)) return null;
  const rest = name.slice(MCP_PREFIX.length);
  const end = rest.indexOf("__");
  if (end <= 0 || end + 2 === rest.length) return null;
  const server = rest.slice(0, end);
  const tool = rest.slice(end + 2);
  const hyphen = tool.indexOf("-");
  const client =
    hyphen > 0 && hyphen + 1 < tool.length ? tool.slice(0, hyphen) : null;
  if (server === LEGACY_GATEWAY_SERVER) {
    return client !== null
      ? {
          server: serverOfClient(client),
          tool: tool.slice(hyphen + 1),
          platform: true,
        }
      : { server, tool, platform: true };
  }
  if (server.startsWith(SHARED_SERVER_PREFIX)) {
    return {
      server: server.slice(SHARED_SERVER_PREFIX.length),
      tool,
      platform: true,
    };
  }
  if (client !== null && isClientOf(client, server)) {
    return { server, tool: tool.slice(hyphen + 1), platform: true };
  }
  return { server, tool, platform: false };
}
