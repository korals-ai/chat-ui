// Touch on the co-browse canvas, phone-style (Muse / noVNC / Guacamole
// "absolute" touch mode): a tap clicks where the finger was, a long press
// right-clicks, and a swipe scrolls the page instead of dragging the mouse.
// Coordinates are already remote (page) pixels.

export const TAP_SLOP_PX = 10;
export const LONG_PRESS_MS = 500;

type TouchIntent =
  | { kind: "click"; x: number; y: number; button: "left" | "right" }
  | { kind: "scroll"; x: number; y: number; dx: number; dy: number };

interface Point {
  x: number;
  y: number;
}

export class TouchGesture {
  private start: (Point & { t: number }) | null = null;
  private last: Point | null = null;
  private scrolling = false;

  down(x: number, y: number, t: number): void {
    this.start = { x, y, t };
    this.last = { x, y };
    this.scrolling = false;
  }

  move(x: number, y: number): TouchIntent | null {
    const { start, last } = this;
    if (!start || !last) return null;
    if (!this.scrolling && Math.hypot(x - start.x, y - start.y) < TAP_SLOP_PX)
      return null;
    this.scrolling = true;
    this.last = { x, y };
    // The finger drags the page: moving up scrolls the page down.
    return { kind: "scroll", x, y, dx: last.x - x, dy: last.y - y };
  }

  up(t: number): TouchIntent | null {
    const start = this.start;
    const scrolled = this.scrolling;
    this.cancel();
    if (!start || scrolled) return null;
    return {
      kind: "click",
      x: start.x,
      y: start.y,
      button: t - start.t >= LONG_PRESS_MS ? "right" : "left",
    };
  }

  cancel(): void {
    this.start = null;
    this.last = null;
    this.scrolling = false;
  }
}
