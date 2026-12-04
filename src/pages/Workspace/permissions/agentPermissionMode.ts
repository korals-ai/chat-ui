import { useQuery } from "@tanstack/react-query";

import { useApiClient } from "@/auth/apiClient";

export const AGENT_PERMISSION_MODE_KEY = ["agent-permission-mode"] as const;
export const AGENT_PERMISSION_MODE_PATH = "/api/agent-permissions/mode";

export interface AgentPermissionMode {
  full_permission: boolean;
}

export function useAgentPermissionMode() {
  const apiClient = useApiClient();
  return useQuery({
    queryKey: AGENT_PERMISSION_MODE_KEY,
    queryFn: () =>
      apiClient.get<AgentPermissionMode>(AGENT_PERMISSION_MODE_PATH),
    retry: 1,
  });
}
