import { useMemo, useState } from "react";
import { ShieldAlert } from "lucide-react";
import type { ToolApprovalOption } from "@assistant-ui/react";

import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import { ownerOnlyAnswerReason } from "@/lib/chatAccess";
import { summarizeToolInput } from "@/lib/summarizeToolInput";
import { toolActionLabel } from "@/lib/toolActionLabel";

interface RequestProps {
  toolName: string;
  input: Record<string, unknown>;
  prompt: string | undefined;
}

interface AnswerableProps extends RequestProps {
  options: readonly ToolApprovalOption[];
  onChoose: (optionId: string) => void;
}

interface ViewerProps extends RequestProps {
  viewerOfOwner: { ownerName: string | null };
}

type Props = AnswerableProps | ViewerProps;

export default function PermissionModal(props: Props) {
  const { toolName, input, prompt } = props;
  const answer = "onChoose" in props ? props : null;
  const viewerOfOwner = "viewerOfOwner" in props ? props.viewerOfOwner : null;
  const [showDetails, setShowDetails] = useState(false);

  const detail = useMemo(
    () => summarizeToolInput(toolName, input),
    [toolName, input],
  );
  const actionLabel = useMemo(() => toolActionLabel(toolName), [toolName]);

  const heading = viewerOfOwner
    ? t("chatPermissionWaitingOwner")
    : t("chatPermissionAllowTitle");

  return (
    <div
      role="region"
      aria-label={heading}
      className="my-2 rounded-xl border border-amber-500/40 bg-[var(--color-surface)] px-4 py-3 shadow-sm"
    >
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-500" />
        <span className="text-sm font-medium text-[var(--color-text)]">
          {heading}
        </span>
        <span className="truncate text-xs text-[var(--color-text-dim)]">
          {actionLabel}
        </span>
      </div>

      <div className="mt-2 space-y-2">
        <div className="text-sm text-[var(--color-text)]">
          {prompt || t("chatPermissionDefaultPrompt")}
        </div>

        {detail && (
          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            className="text-xs text-[var(--color-text-dim)] underline-offset-2 hover:text-[var(--color-text)] hover:underline"
          >
            {showDetails
              ? t("chatPermissionHideDetails")
              : t("chatPermissionShowDetails")}
          </button>
        )}

        {showDetails && detail && (
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-md border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 font-mono text-caption text-[var(--color-text)]">
            {detail}
          </pre>
        )}
      </div>

      {viewerOfOwner && (
        <p role="status" className="mt-3 text-xs text-[var(--color-text-dim)]">
          {ownerOnlyAnswerReason(viewerOfOwner.ownerName)}
        </p>
      )}

      {answer && (
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          {answer.options.map((option) => (
            <Button
              key={option.id}
              variant={option.kind === "allow-once" ? "default" : "outline"}
              title={option.description}
              onClick={() => answer.onChoose(option.id)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
