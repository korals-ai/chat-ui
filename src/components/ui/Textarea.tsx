// Copied from shadcn-ui/ui apps/www/registry/new-york/ui/textarea.tsx at shadcn@2.1.0
// Textarea
// Changed: classes use the app tokens, 16px text on touch (no iOS zoom) and a 2px accent focus ring, as Input does.
// Changed: no TextareaProps interface (the props type is inline), as Input does.
import * as React from "react";

import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[60px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[16px] sm:text-sm placeholder:text-[var(--color-text-dim)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
