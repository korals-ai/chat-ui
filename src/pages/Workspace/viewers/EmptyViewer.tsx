import { FileText, Upload } from "lucide-react";

import { t } from "@/i18n";

export default function EmptyViewer() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-[var(--color-text-dim)]">
      <FileText className="h-12 w-12 opacity-40" />
      <p className="text-sm">{t("viewersEmptySelectFile")}</p>
      <p className="flex items-center gap-1 text-xs">
        <Upload className="h-3 w-3" /> {t("viewersEmptyDragToUpload")}
      </p>
    </div>
  );
}
