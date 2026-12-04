import { useMutation, useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

import { META_SEPARATOR } from "./consoleText";

import type { ApiError } from "@/api/client";

import {
  historyKey,
  type InstructionFilesClient,
} from "./instructionFilesClient";
import type { ProviderFileVersion } from "./providerApi";

interface ProviderFileHistoryProps {
  files: Pick<InstructionFilesClient, "scope" | "fileHistory" | "restoreFile">;
  path: string;
  disabled: boolean;
  onRestored: (seq: number) => void;
}

export function ProviderFileHistory({
  files: client,
  path,
  disabled,
  onRestored,
}: ProviderFileHistoryProps) {
  const history = useQuery<ProviderFileVersion[], ApiError>({
    queryKey: historyKey(client.scope, path),
    queryFn: () => client.fileHistory(path),
    retry: false,
  });

  const restore = useMutation<void, ApiError, number>({
    mutationFn: (seq) => client.restoreFile(path, seq),
    onSuccess: (_r, seq) => onRestored(seq),
  });

  const versions = history.data ?? [];
  const current = versions[0]?.seq;

  return (
    <div className="mt-4" data-testid="file-history">
      <h4 className="text-xs font-medium">{t("consoleHistoryTitle")}</h4>
      <p className="mt-0.5 text-caption text-[var(--color-text-muted)]">
        {t("consoleHistoryIntro")}
      </p>
      {history.isLoading && (
        <p className="mt-2 text-xs text-[var(--color-text-muted)]">
          {t("consoleHistoryLoading")}
        </p>
      )}
      {history.isError && (
        <p className="mt-2 text-xs text-red-600">
          {history.error.detail ?? history.error.message}
        </p>
      )}
      {versions.length > 0 && (
        <ul className="mt-2 divide-y divide-[var(--color-border)]">
          {versions.map((v) => (
            <li
              key={v.seq}
              data-testid={`history-row-${v.seq}`}
              className="py-1.5 text-xs"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate">
                  <span className="font-medium tabular-nums">#{v.seq}</span>
                  {META_SEPARATOR}
                  {[
                    new Date(v.created_at).toLocaleString(),
                    v.actor,
                    v.content === null ? t("consoleHistoryDeleted") : null,
                    v.seq === current ? t("consoleHistoryCurrent") : null,
                  ]
                    .filter(Boolean)
                    .join(META_SEPARATOR)}
                </span>
                {v.seq !== current && v.content !== null && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled || restore.isPending}
                    onClick={() => restore.mutate(v.seq)}
                  >
                    {restore.isPending && restore.variables === v.seq
                      ? t("consoleHistoryRestoring")
                      : t("consoleHistoryRestore")}
                  </Button>
                )}
              </div>
              {v.content !== null && (
                <details className="mt-1">
                  <summary className="cursor-pointer text-caption text-[var(--color-text-muted)]">
                    {t("consoleHistoryShowContent")}
                  </summary>
                  <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded bg-[var(--color-surface-2)] p-2 font-mono text-caption">
                    {v.content}
                  </pre>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
      {restore.isError && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {restore.error.detail ?? restore.error.message}
        </p>
      )}
    </div>
  );
}
