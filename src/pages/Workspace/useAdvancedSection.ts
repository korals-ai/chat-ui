import { useState } from "react";

const KEY = "sidebar.advanced";

function readStored(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "open";
  } catch {
    return false;
  }
}

// Whether the sidebar's Advanced group is open: the person's last choice, and
// open while one of its pages is showing, so the current row is never hidden.
export function useAdvancedSection(pageShown: boolean) {
  const [open, setOpen] = useState(readStored);
  const [seenPageShown, setSeenPageShown] = useState(false);
  if (pageShown !== seenPageShown) {
    setSeenPageShown(pageShown);
    if (pageShown) setOpen(true);
  }
  const toggle = () => {
    try {
      window.localStorage.setItem(KEY, open ? "closed" : "open");
    } catch {
      // A browser that refuses storage still toggles for this visit.
    }
    setOpen(!open);
  };
  return { open, toggle };
}
