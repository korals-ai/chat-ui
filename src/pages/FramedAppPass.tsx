import { t } from "@/i18n";

// /app-pass inside the chat's app frame: main.tsx has already told the
// parent the frame needs a pass, and boots nothing else here (no sign-in,
// no token renewal racing the parent's), so the parent swaps this page for
// the app or for "Open in a new tab".
export default function FramedAppPass() {
  return (
    <p
      role="status"
      className="p-8 text-center text-[13px] text-[var(--color-text-dim)]"
    >
      {t("appsPassOpening")}
    </p>
  );
}
