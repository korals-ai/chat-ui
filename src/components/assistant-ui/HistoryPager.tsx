import { useAui, useAuiState } from "@assistant-ui/react";
import { useCallback, useEffect, useRef } from "react";

import { t } from "@/i18n";

const VIEWPORT_SELECTOR = "[data-chat-viewport]";

const ROOT_MARGIN_PX = 600;

const AT_BOTTOM_SLACK_PX = 40;

const FILL_SETTLE_MS = 700;

export function ThreadHistoryPager() {
  const aui = useAui();
  const hasEarlier = useAuiState((s) => s.thread.hasEarlier);
  const loading = useAuiState((s) => s.thread.isLoadingEarlier);
  const firstMessageId = useAuiState((s) => s.thread.messages[0]?.id ?? null);
  const loadEarlier = useCallback(() => {
    void aui.thread.loadEarlier();
  }, [aui]);
  return (
    <HistoryPager
      hasEarlier={hasEarlier}
      loading={loading}
      pageKey={firstMessageId}
      loadEarlier={loadEarlier}
    />
  );
}

export function HistoryPager({
  hasEarlier,
  loading,
  pageKey,
  loadEarlier,
}: {
  hasEarlier: boolean;
  loading: boolean;
  pageKey: string | null;
  loadEarlier: () => void;
}) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const armedRef = useRef(false);
  const lastScrollTopRef = useRef<number | null>(null);
  const lastTriggeredPageRef = useRef<string | null>(null);
  const scrollRafRef = useRef<number | null>(null);
  const lastFilledPageRef = useRef<string | null>(null);

  useEffect(() => {
    if (!hasEarlier || loading) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const viewport = sentinel.closest<HTMLElement>(VIEWPORT_SELECTOR);
    if (!viewport) return;
    if (typeof IntersectionObserver === "undefined") return;

    const trigger = () => {
      if (!armedRef.current) return;
      const overflows =
        viewport.scrollHeight > viewport.clientHeight + AT_BOTTOM_SLACK_PX;
      const nearBottom =
        viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <
        AT_BOTTOM_SLACK_PX;
      if (!overflows || nearBottom) return;
      const sentinelBottom = sentinel.getBoundingClientRect().bottom;
      const viewportTop = viewport.getBoundingClientRect().top;
      if (sentinelBottom < viewportTop - ROOT_MARGIN_PX) return;
      if (pageKey !== null && pageKey === lastTriggeredPageRef.current) return;
      lastTriggeredPageRef.current = pageKey;
      loadEarlier();
    };

    if (lastScrollTopRef.current === null) {
      lastScrollTopRef.current = viewport.scrollTop;
    }
    const onScroll = () => {
      const previous = lastScrollTopRef.current;
      const current = viewport.scrollTop;
      lastScrollTopRef.current = current;
      if (previous !== null && current < previous - 1) {
        armedRef.current = true;
        lastTriggeredPageRef.current = null;
        if (scrollRafRef.current === null) {
          scrollRafRef.current = requestAnimationFrame(() => {
            scrollRafRef.current = null;
            trigger();
          });
        }
      }
    };
    viewport.addEventListener("scroll", onScroll, { passive: true });

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) trigger();
      },
      { root: viewport, rootMargin: `${ROOT_MARGIN_PX}px 0px 0px 0px` },
    );
    io.observe(sentinel);
    return () => {
      io.disconnect();
      viewport.removeEventListener("scroll", onScroll);
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
    };
  }, [hasEarlier, loading, pageKey, loadEarlier]);

  useEffect(() => {
    if (!hasEarlier || loading) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const viewport = sentinel.closest<HTMLElement>(VIEWPORT_SELECTOR);
    if (!viewport) return;
    const fits = () =>
      viewport.clientHeight > 0 &&
      viewport.scrollHeight <= viewport.clientHeight + AT_BOTTOM_SLACK_PX;
    if (!fits()) return;
    const timer = window.setTimeout(() => {
      if (!fits()) return;
      if (pageKey !== null && pageKey === lastFilledPageRef.current) return;
      lastFilledPageRef.current = pageKey;
      loadEarlier();
    }, FILL_SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [hasEarlier, loading, pageKey, loadEarlier]);

  if (!hasEarlier) return null;
  return (
    <div
      ref={sentinelRef}
      data-history-pager
      className="flex items-center justify-center py-3 text-[12px] text-[var(--color-text-dim)]"
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-2 w-2 animate-pulse rounded-full bg-[var(--color-accent)]"
          />
          {t("chatHistoryLoadingEarlier")}
        </span>
      ) : (
        <button
          type="button"
          onClick={loadEarlier}
          className="cursor-pointer hover:text-[var(--color-text)]"
        >
          {t("chatHistoryLoadEarlier")}
        </button>
      )}
    </div>
  );
}
