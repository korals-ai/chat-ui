import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/Button";
import { useApiClient } from "@/auth/apiClient";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";

import {
  AGENT_PERMISSION_MODE_KEY,
  AGENT_PERMISSION_MODE_PATH,
  type AgentPermissionMode,
  useAgentPermissionMode,
} from "./agentPermissionMode";

export function FullPermissionSetting() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useAgentPermissionMode();

  const save = useMutation({
    mutationFn: (fullPermission: boolean) =>
      apiClient.put<AgentPermissionMode>(AGENT_PERMISSION_MODE_PATH, {
        full_permission: fullPermission,
      }),
    onMutate: (fullPermission) => {
      const previous = queryClient.getQueryData<AgentPermissionMode>(
        AGENT_PERMISSION_MODE_KEY,
      );
      queryClient.setQueryData<AgentPermissionMode>(AGENT_PERMISSION_MODE_KEY, {
        full_permission: fullPermission,
      });
      return { previous };
    },
    onError: (_err, _fullPermission, context) => {
      if (context?.previous) {
        queryClient.setQueryData(AGENT_PERMISSION_MODE_KEY, context.previous);
      }
    },
    onSuccess: (answer) => {
      queryClient.setQueryData(AGENT_PERMISSION_MODE_KEY, answer);
    },
  });

  if (isLoading) {
    return (
      <p className="py-3 text-sm text-[var(--color-text-muted)]">
        {t("loading")}
      </p>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] px-4 py-3">
        <p className="text-sm text-[var(--color-text-muted)]">
          {t("permissionsFullLoadFailed")}
        </p>
        <Button variant="outline" size="sm" onClick={() => void refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const on = data.full_permission;

  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
      <div className="flex items-start justify-between gap-4">
        <label htmlFor="full-permission-switch" className="min-w-0">
          <span
            id="full-permission-title"
            className="block text-sm font-medium text-[var(--color-text)]"
          >
            {t("permissionsFullTitle")}
          </span>
          <span
            id="full-permission-hint"
            className="mt-0.5 block text-[13px] text-[var(--color-text-dim)]"
          >
            {t("permissionsFullHint")}
          </span>
        </label>
        <button
          id="full-permission-switch"
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="full-permission-title"
          aria-describedby="full-permission-hint"
          disabled={save.isPending}
          onClick={() => save.mutate(!on)}
          className={cn(
            "relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] disabled:opacity-50",
            "pointer-coarse:before:absolute pointer-coarse:before:-inset-3 pointer-coarse:before:content-['']",
            on ? "bg-[var(--color-accent)]" : "bg-[var(--color-border)]",
          )}
        >
          <span
            className={cn(
              "inline-block h-4 w-4 rounded-full bg-white shadow transition-transform",
              on
                ? "translate-x-4 rtl:-translate-x-4"
                : "translate-x-0.5 rtl:-translate-x-0.5",
            )}
          />
        </button>
      </div>
      {save.isError && (
        <p
          role="alert"
          className="mt-2 text-[13px] text-[var(--color-negative)]"
        >
          {t("permissionsFullSaveFailed")}
        </p>
      )}
    </div>
  );
}
