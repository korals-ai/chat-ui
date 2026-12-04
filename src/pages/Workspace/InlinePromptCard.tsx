import type { ReactNode } from "react";

export function InlinePromptCard({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
      {children}
    </div>
  );
}
