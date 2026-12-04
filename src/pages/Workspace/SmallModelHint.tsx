import { Info } from "lucide-react";
import type { KeyboardEvent, SyntheticEvent } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";
import { t } from "@/i18n";

// Inside a menu row the icon must not reach the row's select handlers:
// Radix Menu.Item selects on click, pointerup and Enter/Space.
function stop(e: SyntheticEvent): void {
  e.stopPropagation();
}

function stopSelectKeys(e: KeyboardEvent): void {
  if (e.key === "Enter" || e.key === " ") e.stopPropagation();
}

/** Renders nothing unless the model names its cheaper background model. */
export function SmallModelHint({ label }: { label?: string | null }) {
  if (!label) return null;
  const text = t("chatSmallModelHint", { label });
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          tabIndex={0}
          aria-label={text}
          data-testid="small-model-hint"
          className="inline-flex shrink-0 cursor-help items-center text-[var(--color-text-dim)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
          onClick={stop}
          onPointerUp={stop}
          onKeyDown={stopSelectKeys}
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">{text}</TooltipContent>
    </Tooltip>
  );
}
