import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { useSharers } from "@/hooks/useSharers";
import { t, type MessageKey } from "@/i18n";
import { api } from "@/lib/api";
import { invalidateFoldersOf } from "@/lib/workspaceFolders";
import type { FileNode, Visibility } from "@/types";

const VISIBILITY_CHOICES: { value: Visibility; label: MessageKey }[] = [
  { value: "team", label: "visibleToTeam" },
  { value: "private", label: "filesSharePrivateToOwner" },
];

interface Props {
  file: FileNode | null;
  onOpenChange: (open: boolean) => void;
}

export default function ShareFileDialog({ file, onOpenChange }: Props) {
  const isDir = file?.is_dir === true;
  return (
    <Dialog open={file !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t(isDir ? "filesShareTitleFolder" : "filesShareTitleFile")}
          </DialogTitle>
          <DialogDescription>
            {file
              ? t("filesShareDescriptionNamed", { name: file.name })
              : t("filesShareDescriptionUnnamed")}
            {isDir ? ` ${t("filesShareFolderPrivateHint")}` : ""}
          </DialogDescription>
        </DialogHeader>
        {file && (
          <FileVisibilityBody
            key={file.path}
            file={file}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function FileVisibilityBody({
  file,
  onClose,
}: {
  file: FileNode;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const radioName = useId();
  const isDir = file.is_dir;
  const [visibility, setVisibility] = useState<Visibility | null>(null);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .getFilePermissions(file.path)
      .then((p) => {
        if (!alive) return;
        setVisibility(p.visibility);
        setOwnerId(p.owner_user_id);
      })
      .catch(() => alive && setLoadError(true));
    return () => {
      alive = false;
    };
  }, [file.path]);

  const owners = useSharers(ownerId ? [ownerId] : undefined);
  const ownerName = owners[0]?.name;

  if (loadError) {
    return (
      <p className="px-1 py-4 text-xs text-red-500">
        {t(isDir ? "filesShareLoadFailedFolder" : "filesShareLoadFailedFile")}
      </p>
    );
  }
  if (visibility === null) {
    return (
      <p className="px-1 py-4 text-xs text-[var(--color-text-dim)]">
        {t("loading")}
      </p>
    );
  }

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.setFilePermissions({ path: file.path, visibility });
      await invalidateFoldersOf(queryClient, [file.path]);
      onClose();
    } catch (err) {
      const is403 = err instanceof Error && err.message.includes("403");
      setError(
        is403
          ? ownerName
            ? t("filesShareOnlyOwnerNamed", { name: ownerName })
            : t(isDir ? "filesShareOnlyOwnerFolder" : "filesShareOnlyOwnerFile")
          : t(
              isDir
                ? "filesShareUpdateFailedFolder"
                : "filesShareUpdateFailedFile",
            ),
      );
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {(ownerName || !ownerId) && (
        <p
          className="text-xs text-[var(--color-text-dim)]"
          data-testid="file-owner"
        >
          {ownerName
            ? t("filesShareOwner", { name: ownerName })
            : t(isDir ? "filesShareNoOwnerFolder" : "filesShareNoOwnerFile")}
        </p>
      )}
      <div role="radiogroup" className="flex flex-col gap-1.5">
        {VISIBILITY_CHOICES.map((choice) => (
          <label
            key={choice.value}
            className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--color-text)]"
          >
            <input
              type="radio"
              name={radioName}
              value={choice.value}
              checked={visibility === choice.value}
              onChange={() => setVisibility(choice.value)}
              className="h-4 w-4 cursor-pointer accent-[var(--color-accent)]"
            />
            {t(choice.label)}
          </label>
        ))}
      </div>

      {error && (
        <p className="rounded-md bg-red-500/10 px-2.5 py-1.5 text-caption text-red-500">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClose}
          disabled={saving}
        >
          {t("filesCancel")}
        </Button>
        <Button type="button" size="sm" onClick={handleSave} disabled={saving}>
          {saving ? t("filesSaving") : t("filesSave")}
        </Button>
      </DialogFooter>
    </div>
  );
}
