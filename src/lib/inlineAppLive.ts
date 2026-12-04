import { useEffect, useSyncExternalStore, type RefObject } from "react";

// Which show_app cards run their frame: a card does while it is on screen or
// within one card of it, at most INLINE_APP_LIVE_MAX at once, so a long chat
// or a tall screen never holds a frame per call. Every other card keeps its
// size and draws a placeholder; its frame comes back when it scrolls near.

export const INLINE_APP_LIVE_MAX = 3;
// One desktop card (the frame is at most 440px), so the next card's app is
// booting while the one before it still fills the screen.
export const INLINE_APP_LEAD_PX = 440;
// A live card keeps its frame against a closer one until that one is this
// much closer, so scrolling to and fro at the edge does not swap frames.
export const INLINE_APP_KEEP_PX = 120;

const CHAT_VIEWPORT_SELECTOR = "[data-chat-viewport]";
const ON_SCREEN_THRESHOLDS = [0, 0.5, 1];

export type InlineAppPlace = {
  id: string;
  near: boolean;
  gap: number;
  live: boolean;
};

// gap: px between the card and the visible thread, 0 when any of it shows.
export function pickLiveInlineApps(
  places: readonly InlineAppPlace[],
  max: number,
): Set<string> {
  const rank = (p: InlineAppPlace) => p.gap - (p.live ? INLINE_APP_KEEP_PX : 0);
  const picked = places
    .filter((p) => p.near || p.gap === 0)
    .sort(
      (a, b) =>
        Number(a.gap > 0) - Number(b.gap > 0) ||
        rank(a) - rank(b) ||
        Number(b.live) - Number(a.live),
    )
    .slice(0, max);
  return new Set(picked.map((p) => p.id));
}

type Watched = { el: HTMLElement; root: HTMLElement | null; near: boolean };

const watched = new Map<string, Watched>();
let live: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();

function gapToView({ el, root }: Watched): number {
  const card = el.getBoundingClientRect();
  const view = root
    ? root.getBoundingClientRect()
    : { top: 0, bottom: window.innerHeight };
  return Math.max(0, view.top - card.bottom, card.top - view.bottom);
}

function rerank(): void {
  const places = [...watched].map(([id, w]) => ({
    id,
    near: w.near,
    gap: gapToView(w),
    live: live.has(id),
  }));
  const next = pickLiveInlineApps(places, INLINE_APP_LIVE_MAX);
  if (next.size === live.size && [...next].every((id) => live.has(id))) return;
  live = next;
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useInlineAppLive(
  id: string,
  card: RefObject<HTMLElement | null>,
  enabled: boolean,
): boolean {
  useEffect(() => {
    const el = card.current;
    if (!enabled || el === null) return;
    const root = el.closest<HTMLElement>(CHAT_VIEWPORT_SELECTOR);
    const entry: Watched = { el, root, near: false };
    watched.set(id, entry);
    const near = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        if (last) entry.near = last.isIntersecting;
        rerank();
      },
      { root, rootMargin: `${INLINE_APP_LEAD_PX}px 0px` },
    );
    const onScreen = new IntersectionObserver(rerank, {
      root,
      threshold: ON_SCREEN_THRESHOLDS,
    });
    near.observe(el);
    onScreen.observe(el);
    return () => {
      near.disconnect();
      onScreen.disconnect();
      watched.delete(id);
      rerank();
    };
  }, [id, card, enabled]);

  return useSyncExternalStore(
    subscribe,
    () => live.has(id),
    () => false,
  );
}
