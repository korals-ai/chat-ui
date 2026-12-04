export type ViewerFocus = "file" | "browser" | "app" | "log" | "terminal";

/** The viewer the tab strip shows: the focused one, else whichever is open. */
export function shownViewer(
  focus: ViewerFocus,
  open: Record<ViewerFocus, boolean>,
): ViewerFocus {
  if (open[focus]) return focus;
  return (
    (["browser", "app", "log", "terminal", "file"] as const).find(
      (v) => open[v],
    ) ?? "file"
  );
}
