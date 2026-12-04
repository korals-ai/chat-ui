import { useAuiState } from "@assistant-ui/react";
import type { FC } from "react";

import { formatSentAt } from "@/lib/formatSentAt";

export const AssistantMessageTime: FC<{ dir: "rtl" | "ltr" }> = ({ dir }) => {
  const custom = useAuiState(
    (s) => s.message.metadata?.custom as { sentAt?: string } | undefined,
  );
  const timeLabel = custom?.sentAt ? formatSentAt(custom.sentAt) : null;
  if (!timeLabel) return null;
  return (
    <time
      dir={dir}
      className="text-caption leading-none text-[var(--color-text-dim)] opacity-80"
    >
      {timeLabel}
    </time>
  );
};
