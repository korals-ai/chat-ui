import { t } from "@/i18n";
import { useObjectUrl } from "@/lib/useObjectUrl";
import type { FileNode } from "@/types";

import ViewerError from "./ViewerError";

export default function ImageViewer({ file }: { file: FileNode }) {
  const { url, error } = useObjectUrl(file.path);

  if (error) return <ViewerError message={error} path={file.path} />;
  if (!url)
    return (
      <div className="p-4 text-xs text-[var(--color-text-dim)]">
        {t("loading")}
      </div>
    );

  return (
    <div className="flex h-full items-center justify-center overflow-auto bg-[var(--color-background)] p-4">
      <img
        src={url}
        alt={file.name}
        className="max-h-full max-w-full object-contain"
      />
    </div>
  );
}
