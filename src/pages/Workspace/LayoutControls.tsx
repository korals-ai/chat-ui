import type { ReactNode } from "react";

import { Button } from "@/components/ui/Button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";

// Screens narrower than this treat the files pane as an overlay-ish rail
// once a file is open (laptop widths; wide screens keep it open).
export const WIDE_LAYOUT_PX = 1280;

export function LayoutButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          aria-label={label}
          className="size-8 text-[var(--color-text-dim)] hover:text-[var(--color-text)] pointer-coarse:size-11 [&_svg]:!h-4 [&_svg]:!w-4"
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

// The drag handle on the sidebar's inner (end) edge.
export function ResizeGrip({
  label,
  onPointerDown,
}: {
  label: string;
  onPointerDown: (e: React.PointerEvent) => void;
}) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      onPointerDown={onPointerDown}
      className="group absolute inset-y-0 -end-1 z-10 w-2 cursor-col-resize"
    >
      <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-transparent transition-all group-hover:w-1 group-hover:bg-[var(--color-accent)]" />
    </div>
  );
}
