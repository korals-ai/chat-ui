import type { ReactNode } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/Dialog";

// A chat table or chart, larger: most of the viewport, scrolling inside.
export default function ExpandDialog({
  open,
  onOpenChange,
  title,
  dir,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  dir: "rtl" | "ltr";
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir={dir}
        aria-describedby={undefined}
        className="max-h-[92vh] w-[96vw] max-w-[min(96vw,1400px)] overflow-y-auto p-4"
      >
        <DialogTitle className="mb-3 pe-8">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
