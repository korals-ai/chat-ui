import { SearchX } from "lucide-react";
import { Link } from "react-router-dom";

import { t } from "@/i18n";

// Any address that is no page of the app. nginx answers it with a 404 and
// the app (nginx-pages/); this is what a person sees there.
export default function NotFound() {
  return (
    <main
      className="flex min-h-full flex-col items-center justify-center gap-3.5 px-6 text-center"
      data-testid="page-not-found"
    >
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[var(--color-surface-2)] text-[var(--color-text-muted)]">
        <SearchX aria-hidden className="h-7 w-7" />
      </div>
      <h1 className="text-[17px] font-medium text-[var(--color-text)]">
        {t("accountPageNotFoundTitle")}
      </h1>
      <p className="max-w-[32ch] text-[13px] text-[var(--color-text-dim)]">
        {t("accountPageNotFoundBody")}
      </p>
      <Link
        to="/"
        className="mt-1 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-text)] hover:bg-[var(--color-surface)]"
      >
        {t("accountBackToStart")}
      </Link>
    </main>
  );
}
