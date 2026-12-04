import type { ReactNode } from "react";

import { uiDir } from "@/i18n";

// The frame of a full-page view in the chat's place: title, who it concerns,
// one line on what it is, then the panels. It takes the install's direction
// like Settings did: the panels' strings carry no per-text `dir`, and under
// the column's left-to-right layout their right-to-left text and punctuation
// garble.
export function PageFrame({
  testId,
  title,
  scope,
  description,
  children,
}: {
  testId: string;
  title: string;
  scope: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div
      dir={uiDir()}
      data-testid={testId}
      className="h-full overflow-y-auto overscroll-contain"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4">
        <header>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="text-xl font-bold text-[var(--color-text)]">
              {title}
            </h1>
            <span className="rounded-full bg-[var(--color-soft)] px-2 py-0.5 text-caption text-[var(--color-text-dim)]">
              {scope}
            </span>
          </div>
          <p className="mt-1 text-[13px] text-[var(--color-text-dim)]">
            {description}
          </p>
        </header>
        <div className="space-y-3">{children}</div>
      </div>
    </div>
  );
}
