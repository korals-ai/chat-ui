// Copied from assistant-ui/assistant-ui packages/ui/src/hooks/use-copy-to-clipboard.ts at @assistant-ui/react@0.14.7
// useCopyToClipboard
// Changed: copyToClipboard also takes a function (sync or async) that yields the text, and is a stable useCallback.
// Changed: a failed write (denied permission) leaves isCopied false instead of throwing.
// Changed: one timer, cleared on a repeat copy and on unmount.
import { useCallback, useEffect, useRef, useState } from "react";

const COPIED_DURATION_MS = 3000;

export function useCopyToClipboard({
  copiedDuration = COPIED_DURATION_MS,
}: { copiedDuration?: number } = {}) {
  const [isCopied, setIsCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const copyToClipboard = useCallback(
    async (value: string | (() => string | Promise<string>)) => {
      if (typeof navigator === "undefined" || !navigator.clipboard) return;
      try {
        const text = typeof value === "function" ? await value() : value;
        if (!text) return;
        await navigator.clipboard.writeText(text);
        setIsCopied(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setIsCopied(false), copiedDuration);
      } catch {
        // Denied permission, a failed re-read — leave the button unconfirmed
        // rather than claiming a copy that didn't happen.
      }
    },
    [copiedDuration],
  );

  return { isCopied, copyToClipboard };
}
