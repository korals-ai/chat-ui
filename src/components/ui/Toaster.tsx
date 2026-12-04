// Copied from assistant-ui/assistant-ui packages/ui/src/components/react/ui/base/sonner.tsx at @assistant-ui/react@0.15.32
// Toaster
// Changed: theme comes from lib/theme (zustand), not next-themes; dir follows the install language (uiDir).
// Changed: position bottom-center and unstyled; per-type tints, type icons and cancel/close button classes dropped.
// Changed: takes no props (one call site); the action button is h-7 px-2.5.
import { Toaster as Sonner } from "sonner";

import { uiDir } from "@/i18n";
import { useTheme } from "@/lib/theme";

export function Toaster() {
  const theme = useTheme((s) => s.theme);
  return (
    <Sonner
      theme={theme === "dark" ? "dark" : "light"}
      dir={uiDir()}
      position="bottom-center"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "bg-popover text-popover-foreground ring-foreground/10 flex w-(--width) items-center gap-2.5 rounded-xl p-3.5 font-sans ring-1 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.25)]",
          content: "flex min-w-0 flex-col gap-0.5",
          title: "text-sm font-medium",
          description: "text-muted-foreground text-xs",
          actionButton:
            "bg-background border-foreground/15 hover:border-foreground/30 ms-auto h-7 shrink-0 rounded-md border px-2.5 text-xs font-medium transition-colors",
        },
      }}
    />
  );
}
