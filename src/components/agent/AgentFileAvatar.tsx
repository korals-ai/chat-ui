import { agentNameOf } from "@/lib/agentIdentity";
import { useAgentIdentity } from "@/lib/useAgentIdentity";
import type { FileNode } from "@/types";

import { AgentAvatar, type AgentAvatarSize } from "./AgentAvatar";

// The avatar of the agent whose role file `file` is, in the Files panel's
// `agents` folder (list and icon views), in place of the file-type icon.
export function AgentFileAvatar({
  file,
  size,
}: {
  file: Pick<FileNode, "path" | "modified_at">;
  size: AgentAvatarSize;
}) {
  const name = agentNameOf(file.path) ?? "";
  const agent = useAgentIdentity(name, file);
  return <AgentAvatar agent={agent} size={size} />;
}
