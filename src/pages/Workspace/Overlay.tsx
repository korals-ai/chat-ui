import { type ReactNode } from "react";

import { t, uiDir } from "@/i18n";

export function Overlay({
  side,
  onClose,
  children,
}: {
  side: "start" | "end";
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div dir={uiDir()} className="fixed inset-0 z-50 flex">
      <button
        type="button"
        aria-label={t("shellCloseOverlay")}
        className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className={
          "relative z-10 h-full w-[85vw] max-w-[280px] border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl backdrop-blur-xl " +
          (side === "start"
            ? "border-e animate-in slide-in-from-start"
            : "ms-auto border-s animate-in slide-in-from-end")
        }
      >
        {children}
      </div>
    </div>
  );
}
