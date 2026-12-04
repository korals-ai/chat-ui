import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useApiClient } from "@/auth/apiClient";
import type { AvatarStyle, MeResponse } from "@/auth/types";
import { useMe } from "@/auth/useMe";
import Avatar from "@/components/Avatar";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { t, type MessageKey } from "@/i18n";
import {
  PALETTE,
  PALETTE_NAMES,
  PRESET_KEYS,
  presetBackground,
} from "@/lib/avatar";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Tab = "initials" | "preset" | "upload";
const TABS: Tab[] = ["initials", "preset", "upload"];
const TAB_LABEL: Record<Tab, MessageKey> = {
  initials: "accountAvatarTabInitials",
  preset: "accountAvatarTabPreset",
  upload: "accountAvatarTabUpload",
};

export default function AvatarPickerDialog({ open, onOpenChange }: Props) {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const me = useMe();
  const [tab, setTab] = useState<Tab>("initials");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const userId = me.data?.id ?? "";
  const name = me.data?.pinned_name ?? me.data?.name ?? me.data?.email ?? null;
  const kind = me.data?.avatar_kind ?? "initials";
  const color = me.data?.avatar_color ?? null;
  const preset = me.data?.avatar_preset ?? null;

  function applyStyle(style: AvatarStyle) {
    queryClient.setQueryData<MeResponse | null>(["me"], (prev) =>
      prev
        ? {
            ...prev,
            avatar_kind: style.kind,
            avatar_color: style.color,
            avatar_preset: style.preset,
          }
        : prev,
    );
    void queryClient.invalidateQueries({ queryKey: ["avatarPhoto", userId] });
  }

  async function runSave(
    action: () => Promise<AvatarStyle>,
    failureMessage: string,
  ) {
    setSaving(true);
    setError(null);
    try {
      applyStyle(await action());
    } catch {
      setError(failureMessage);
    } finally {
      setSaving(false);
    }
  }

  const pickColor = (c: string | null) =>
    runSave(
      () =>
        api.patch<AvatarStyle>("/api/me/avatar", {
          kind: "initials",
          color: c,
        }),
      t("accountAvatarSaveFailed"),
    );

  const pickPreset = (p: string) =>
    runSave(
      () =>
        api.patch<AvatarStyle>("/api/me/avatar", { kind: "preset", preset: p }),
      t("accountAvatarSaveFailed"),
    );

  const uploadPhoto = (file: File) =>
    runSave(() => {
      const form = new FormData();
      form.append("file", file);
      return api.sendForm<AvatarStyle>("PUT", "/api/me/avatar/photo", form);
    }, t("accountAvatarUploadFailed"));

  const removePhoto = () =>
    runSave(
      () => api.del<AvatarStyle>("/api/me/avatar/photo"),
      t("accountAvatarRemoveFailed"),
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("accountAvatarTitle")}</DialogTitle>
          <DialogDescription>{t("accountAvatarDescription")}</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-4">
          <Avatar
            userId={userId}
            name={name}
            avatarKind={kind}
            avatarColor={color}
            avatarPreset={preset}
            size={56}
          />
          <div className="flex gap-1 rounded-md border border-[var(--color-border)] p-0.5">
            {TABS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                  tab === id
                    ? "bg-[var(--color-surface-2)] text-[var(--color-text)]"
                    : "text-[var(--color-text-dim)] hover:bg-[var(--color-surface-2)]",
                )}
              >
                {t(TAB_LABEL[id])}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          {tab === "initials" && (
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={t("accountAvatarColorGroup")}
            >
              {PALETTE_NAMES.map((n) => {
                const hex = PALETTE[n];
                const selected = kind === "initials" && color === hex;
                return (
                  <button
                    key={n}
                    type="button"
                    aria-label={t("accountAvatarUseColor", { color: n })}
                    aria-pressed={selected}
                    disabled={saving}
                    onClick={() => void pickColor(hex)}
                    className={cn(
                      "h-7 w-7 rounded-full border-2 transition-colors",
                      selected
                        ? "border-[var(--color-text)]"
                        : "border-transparent",
                    )}
                    style={{ background: hex }}
                  />
                );
              })}
            </div>
          )}

          {tab === "preset" && (
            <div
              className="grid grid-cols-8 gap-2"
              role="group"
              aria-label={t("accountAvatarPresetGroup")}
            >
              {PRESET_KEYS.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-label={t("accountAvatarPresetOption", { preset: p })}
                  aria-pressed={kind === "preset" && preset === p}
                  disabled={saving}
                  onClick={() => void pickPreset(p)}
                  className={cn(
                    "aspect-square rounded-full border-2 transition-colors",
                    kind === "preset" && preset === p
                      ? "border-[var(--color-accent)]"
                      : "border-transparent",
                  )}
                  style={{ background: presetBackground(p) }}
                />
              ))}
            </div>
          )}

          {tab === "upload" && (
            <div className="flex flex-col items-center gap-3">
              <label
                className={cn(
                  "flex w-full cursor-pointer flex-col items-center gap-1 rounded-md border border-dashed p-5",
                  "border-[var(--color-border)] text-center text-xs text-[var(--color-text-dim)]",
                  "hover:border-[var(--color-accent)] hover:text-[var(--color-text)]",
                  saving && "pointer-events-none opacity-50",
                )}
              >
                <span>{t("accountAvatarUploadHint")}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  className="hidden"
                  disabled={saving}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void uploadPhoto(file);
                  }}
                />
              </label>
              {kind === "photo" && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={saving}
                  onClick={() => void removePhoto()}
                >
                  {t("accountAvatarRemovePhoto")}
                </Button>
              )}
            </div>
          )}
        </div>

        {error && <p className="mt-3 text-xs text-red-500">{error}</p>}

        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            {t("accountDone")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
