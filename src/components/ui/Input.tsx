// Copied from shadcn-ui/ui apps/www/registry/new-york/ui/input.tsx at shadcn@2.1.0
// Input
// Changed: classes use the app tokens, 16px text on touch (no iOS zoom) and a 2px accent focus ring; file: styles dropped.
// Changed: no InputProps interface and no explicit type prop (it passes through ...props).
import * as React from "react";

import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-9 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1 text-[16px] sm:text-sm placeholder:text-[var(--color-text-dim)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] disabled:opacity-50",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";
