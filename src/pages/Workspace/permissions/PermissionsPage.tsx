import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/Button";
import { useApiClient } from "@/auth/apiClient";
import { t, withNodes } from "@/i18n";

import { PageFrame } from "../PageFrame";
import { useAgentPermissionMode } from "./agentPermissionMode";
import { FullPermissionSetting } from "./FullPermissionSetting";

interface PermissionRule {
  id: string;
  tool_name: string;
  label: string;
  created_at: string;
}

export function PermissionsPage() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  const [revoking, setRevoking] = useState<string | null>(null);
  const fullPermission = useAgentPermissionMode().data?.full_permission;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["agent-permissions"],
    queryFn: () =>
      apiClient.get<{ rules: PermissionRule[] }>("/api/agent-permissions"),
    retry: 1,
  });

  const handleRevoke = async (ruleId: string) => {
    setRevoking(ruleId);
    try {
      await apiClient.del(`/api/agent-permissions/${ruleId}`);
    } finally {
      setRevoking(null);
      void queryClient.invalidateQueries({ queryKey: ["agent-permissions"] });
    }
  };

  const rules = data?.rules ?? [];

  return (
    <PageFrame
      testId="permissions-page"
      title={t("permissions")}
      scope={t("permissionsScope")}
      description={t("permissionsDescription")}
    >
      <FullPermissionSetting />

      {fullPermission && (
        <p className="pt-1 text-[13px] text-[var(--color-text-dim)]">
          {t("permissionsFullRulesNote")}
        </p>
      )}

      {isLoading && (
        <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
          {t("loading")}
        </p>
      )}

      {isError && (
        <div className="flex flex-col items-center gap-3 py-6">
          <p className="text-center text-sm text-[var(--color-text-muted)]">
            {t("permissionsLoadFailed")}
          </p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            {t("retry")}
          </Button>
        </div>
      )}

      {!isLoading && !isError && rules.length === 0 && (
        <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
          {withNodes(t("permissionsEmpty"), {
            option: (
              <span className="font-medium">
                {t("permissionsRememberOption")}
              </span>
            ),
          })}
        </p>
      )}

      {rules.map((rule) => (
        <div
          key={rule.id}
          className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2"
        >
          <span dir="auto" className="min-w-0 text-sm text-[var(--color-text)]">
            {rule.label}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0 text-[var(--color-text-muted)] hover:text-red-500 pointer-coarse:h-[44px] pointer-coarse:w-[44px]"
            onClick={() => void handleRevoke(rule.id)}
            disabled={revoking === rule.id}
            aria-label={t("permissionsRevoke", { label: rule.label })}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
    </PageFrame>
  );
}
