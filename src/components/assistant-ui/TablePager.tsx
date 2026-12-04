import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";

import { intlLocale, t } from "@/i18n";
import { pageList } from "@/lib/chatTable";
import { cn } from "@/lib/utils";

const PAGE_GAP = "…";

type TablePagerProps = {
  page: number;
  pages: number;
  dir: "rtl" | "ltr";
  onPage: (page: number) => void;
};

const BUTTON =
  "inline-flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-40";

export default function TablePager({
  page,
  pages,
  dir,
  onPage,
}: TablePagerProps) {
  // Page numbers in the UI language's digits; the table's direction only
  // turns the arrows.
  const digits = useMemo(
    () =>
      new Intl.NumberFormat(intlLocale() ?? "en-US", {
        useGrouping: false,
      }),
    [],
  );
  const Previous = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  const last = pages - 1;

  return (
    <nav
      aria-label={t("tablePages")}
      dir={dir}
      data-print-hide
      className="flex flex-wrap items-center justify-center gap-1 border-border border-t bg-muted px-2 py-1 text-xs tabular-nums"
    >
      <button
        type="button"
        aria-label={t("previousPage")}
        disabled={page === 0}
        onClick={() => onPage(page - 1)}
        className={cn(BUTTON, "enabled:hover:bg-hover")}
      >
        <Previous className="size-4" />
      </button>
      {pageList(page, pages).map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-muted-foreground">
            {PAGE_GAP}
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-current={item === page ? "page" : undefined}
            onClick={() => onPage(item)}
            className={cn(
              BUTTON,
              item === page
                ? "bg-primary/15 font-medium text-primary"
                : "hover:bg-hover",
            )}
          >
            {digits.format(item + 1)}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label={t("nextPage")}
        disabled={page === last}
        onClick={() => onPage(page + 1)}
        className={cn(BUTTON, "enabled:hover:bg-hover")}
      >
        <Next className="size-4" />
      </button>
    </nav>
  );
}
