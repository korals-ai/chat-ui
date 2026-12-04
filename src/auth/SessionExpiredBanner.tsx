import { t } from "@/i18n";

export function SessionExpiredBanner({
  onResignin,
}: {
  onResignin: () => void;
}) {
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-4 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900"
    >
      <span>{t("accountSessionExpired")}</span>
      <button
        type="button"
        onClick={onResignin}
        className="rounded border border-amber-300 bg-white px-3 py-1 text-xs font-medium hover:bg-amber-100"
      >
        {t("accountSignInAgain")}
      </button>
    </div>
  );
}
