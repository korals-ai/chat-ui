import { AlertTriangle, Loader2 } from "lucide-react";

import { t, type MessageKey } from "@/i18n";
import type { WarmingCause } from "@/lib/workspaceStart";

interface Props {
  stalled: boolean;
  variant: "panel" | "banner";
  cause: WarmingCause;
}

const COPY: Record<
  WarmingCause,
  Record<"waiting" | "stalled", { title: MessageKey; hint: MessageKey }>
> = {
  workspace: {
    waiting: { title: "workspaceRestarting", hint: "workspaceRestartingHint" },
    stalled: {
      title: "workspaceRestartStalled",
      hint: "workspaceRestartStalledHint",
    },
  },
  platform: {
    waiting: {
      title: "platformReconnecting",
      hint: "platformReconnectingHint",
    },
    stalled: {
      title: "platformReconnectStalled",
      hint: "platformReconnectStalledHint",
    },
  },
};

export function WorkspaceStarting({ stalled, variant, cause }: Props) {
  const copy = COPY[cause][stalled ? "stalled" : "waiting"];
  const title = t(copy.title);
  const hint = t(copy.hint);
  const Icon = stalled ? AlertTriangle : Loader2;
  const iconClass = stalled ? "text-amber-600" : "animate-spin";
  if (variant === "banner")
    return (
      <div
        role="status"
        className="mx-2 mb-1 rounded-md bg-amber-500/10 px-2 py-1 text-caption text-amber-600"
      >
        {title}
      </div>
    );
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-1.5 px-4 py-4 text-center"
    >
      <Icon className={`h-4 w-4 text-[var(--color-text-dim)] ${iconClass}`} />
      <p className="text-[12px] font-medium text-[var(--color-text)]">
        {title}
      </p>
      <p className="text-caption text-[var(--color-text-dim)]">{hint}</p>
    </div>
  );
}
