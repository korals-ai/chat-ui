import { useRef } from "react";
import { FilePlus, Folder, FolderPlus, Upload } from "lucide-react";

import { t } from "@/i18n";
import { Button } from "@/components/ui/Button";

// The Files panel header's four buttons: new file, new folder, upload files,
// upload a folder (the two hidden pickers sit beside them).
export function ExplorerHeaderButtons({
  onNewFile,
  onNewFolder,
  onUpload,
}: {
  onNewFile: () => void;
  onNewFolder: () => void;
  onUpload: (files: File[]) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const dirRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-0.5">
      <Button
        size="icon"
        variant="ghost"
        className="h-6 w-6"
        title={t("newFile")}
        onClick={onNewFile}
      >
        <FilePlus className="h-3.5 w-3.5" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="h-6 w-6"
        title={t("newFolder")}
        onClick={onNewFolder}
      >
        <FolderPlus className="h-3.5 w-3.5" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="h-6 w-6"
        title={t("uploadFiles")}
        onClick={() => fileRef.current?.click()}
      >
        <Upload className="h-3.5 w-3.5" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="h-6 w-6"
        title={t("filesUploadFolder")}
        onClick={() => dirRef.current?.click()}
      >
        <Folder className="h-3.5 w-3.5" />
      </Button>
      <input
        ref={fileRef}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          if (picked.length) onUpload(picked);
          if (e.target) e.target.value = "";
        }}
      />
      <input
        ref={dirRef}
        type="file"
        hidden
        {...({ webkitdirectory: "", directory: "" } as Record<string, string>)}
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          if (picked.length) onUpload(picked);
          if (e.target) e.target.value = "";
        }}
      />
    </div>
  );
}
