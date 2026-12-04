const DISMISS_KEY = "ui.shareNotice.dismissed";
const SEEN_KEY = "ui.shareNotice.seen";

type Listener = () => void;

let listener: Listener | null = null;

export function subscribeFirstShareNotice(next: Listener): () => void {
  listener = next;
  return () => {
    if (listener === next) listener = null;
  };
}

function suppressed(): boolean {
  try {
    return (
      localStorage.getItem(DISMISS_KEY) === "1" ||
      sessionStorage.getItem(SEEN_KEY) === "1"
    );
  } catch {
    return false;
  }
}

export function notifyFirstTeamChat(): void {
  if (suppressed()) return;
  listener?.();
}

export function dismissFirstShareNotice(forever: boolean): void {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
    if (forever) localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // ignore — worst case the notice shows again
  }
}
