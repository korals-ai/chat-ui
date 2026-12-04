import { useCallback, useEffect, useRef, useState } from "react";

export const MIN_SIDEBAR_WIDTH = 200;
export const MAX_SIDEBAR_WIDTH = 600;
export const DEFAULT_SIDEBAR_WIDTH = 240;

function clampWidth(px: number): number {
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, px));
}

const STORAGE_KEY = "workspace.sidebarWidth";

function loadWidth(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) ? clampWidth(n) : DEFAULT_SIDEBAR_WIDTH;
  } catch {
    return DEFAULT_SIDEBAR_WIDTH;
  }
}

interface ResizableSidebar {
  width: number;
  sidebarRef: React.RefObject<HTMLDivElement | null>;
  onResizeStart: (e: React.PointerEvent) => void;
}

// The sidebar sits at the start edge, so it grows rightward in LTR and
// leftward in RTL.
export function useSidebarWidth(): ResizableSidebar {
  const [width, setWidth] = useState<number>(loadWidth);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const latestWidth = useRef(width);
  useEffect(() => {
    latestWidth.current = width;
  }, [width]);

  const onResizeStart = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    const el = sidebarRef.current;
    const rect = el?.getBoundingClientRect();
    const rtl = el ? getComputedStyle(el).direction === "rtl" : false;
    const growsRight = !rtl;

    const onMove = (ev: PointerEvent) => {
      const next = clampWidth(
        growsRight
          ? ev.clientX - (rect?.left ?? 0)
          : (rect?.right ?? 0) - ev.clientX,
      );
      latestWidth.current = next;
      setWidth(next);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      try {
        window.localStorage.setItem(STORAGE_KEY, String(latestWidth.current));
      } catch {
        // Non-fatal: width just won't persist to the next session.
      }
    };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }, []);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, []);

  return { width, sidebarRef, onResizeStart };
}
