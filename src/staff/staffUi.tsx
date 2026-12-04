// Small pieces every staff page uses.
import type { ReactNode } from "react";

import type { ApiError } from "@/api/client";

export function StaffSection({
  title,
  intro,
  children,
  testId,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <section
      data-testid={testId}
      className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
    >
      <h2 className="text-sm font-medium">{title}</h2>
      {intro && (
        <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{intro}</p>
      )}
      {children}
    </section>
  );
}

/** A failed call's words, as identity sent them. */
export function ErrorText({ error }: { error: ApiError | null | undefined }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-2 text-xs text-red-600">
      {error.detail ?? error.message}
    </p>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium">{label}</span>
      {hint && (
        <span className="ms-1 text-caption text-[var(--color-text-muted)]">
          {hint}
        </span>
      )}
      {children}
    </label>
  );
}
