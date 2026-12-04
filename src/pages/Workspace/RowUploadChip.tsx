import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";

import { t } from "@/i18n";
import { cn } from "@/lib/utils";

export const CHIP_VISIBLE_MS = 6000;
export const CHIP_FADE_MS = 350;

export function RowUploadChip({
  onAdd,
  onDismiss,
}: {
  onAdd: () => void;
  onDismiss: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const removeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (fadeTimer.current) clearTimeout(fadeTimer.current);
    if (removeTimer.current) clearTimeout(removeTimer.current);
    fadeTimer.current = null;
    removeTimer.current = null;
  }, []);

  const scheduleFade = useCallback(() => {
    clearTimers();
    fadeTimer.current = setTimeout(() => setLeaving(true), CHIP_VISIBLE_MS);
    removeTimer.current = setTimeout(onDismiss, CHIP_VISIBLE_MS + CHIP_FADE_MS);
  }, [clearTimers, onDismiss]);

  const keep = useCallback(() => {
    clearTimers();
    setLeaving(false);
  }, [clearTimers]);

  useEffect(() => {
    scheduleFade();
    return clearTimers;
  }, [scheduleFade, clearTimers]);

  return (
    <span
      onMouseEnter={keep}
      onMouseLeave={scheduleFade}
      style={{ transitionDuration: `${CHIP_FADE_MS}ms` }}
      className={cn(
        "flex shrink-0 items-center gap-0.5 rounded-full border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/10 py-0.5 pe-0.5 ps-1.5 text-caption font-medium text-[var(--color-accent)] transition-opacity",
        leaving ? "opacity-0" : "opacity-100",
      )}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          clearTimers();
          onAdd();
          onDismiss();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className="flex items-center gap-1"
      >
        <Plus className="h-3 w-3" />
        {t("filesAddToChat")}
      </button>
      <button
        type="button"
        aria-label={t("filesDismiss")}
        onClick={(e) => {
          e.stopPropagation();
          clearTimers();
          onDismiss();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className="ms-0.5 flex items-center rounded-full border-s border-[var(--color-accent)]/30 ps-1 opacity-70 hover:opacity-100"
      >
        <X className="h-2.5 w-2.5" />
      </button>
    </span>
  );
}
