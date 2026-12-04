// Copied from shadcn-ui/ui apps/www/registry/new-york/ui/resizable.tsx at shadcn@2.1.0
// ResizableHandle
// Changed: only ResizableHandle is kept (the panels and group are react-resizable-panels' own).
// Changed: the grip is lucide's GripVertical (no @radix-ui/react-icons here); colours use the app tokens.
// Changed: the grip icon is aria-hidden; a vertical handle pins its hit area with after:start-0 (logical, for the RTL lint).
import { GripVertical } from "lucide-react";
import * as ResizablePrimitive from "react-resizable-panels";

import { cn } from "@/lib/utils";

export const ResizableHandle = ({
  withHandle,
  className,
  ...props
}: React.ComponentProps<typeof ResizablePrimitive.PanelResizeHandle> & {
  withHandle?: boolean;
}) => (
  <ResizablePrimitive.PanelResizeHandle
    className={cn(
      "relative flex w-px items-center justify-center bg-[var(--color-border)] after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-1 data-[panel-group-direction=vertical]:h-px data-[panel-group-direction=vertical]:w-full data-[panel-group-direction=vertical]:after:start-0 data-[panel-group-direction=vertical]:after:h-1 data-[panel-group-direction=vertical]:after:w-full data-[panel-group-direction=vertical]:after:-translate-y-1/2 data-[panel-group-direction=vertical]:after:translate-x-0 [&[data-panel-group-direction=vertical]>div]:rotate-90",
      className,
    )}
    {...props}
  >
    {withHandle && (
      <div className="z-10 flex h-4 w-3 items-center justify-center rounded-sm border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-dim)]">
        <GripVertical className="h-2.5 w-2.5" aria-hidden />
      </div>
    )}
  </ResizablePrimitive.PanelResizeHandle>
);
