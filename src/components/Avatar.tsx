import { useQuery } from "@tanstack/react-query";

import { useApiClient } from "@/auth/apiClient";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { colorForId, initialsForName, presetBackground } from "@/lib/avatar";

type AvatarSize = 20 | 24 | 28 | 36 | 56;

interface AvatarProps {
  userId: string;
  name?: string | null;
  avatarKind?: string;
  avatarColor?: string | null;
  avatarPreset?: string | null;
  size?: AvatarSize;
  className?: string;
}

function useAvatarPhotoUrl(userId: string, enabled: boolean) {
  const api = useApiClient();
  return useQuery<string | null>({
    queryKey: ["avatarPhoto", userId],
    queryFn: async () => {
      const r = await api.raw(`/api/avatar/${userId}`);
      if (!r.ok) return null;
      return URL.createObjectURL(await r.blob());
    },
    enabled,
    staleTime: 5 * 60_000,
  });
}

export default function Avatar({
  userId,
  name,
  avatarKind = "initials",
  avatarColor,
  avatarPreset,
  size = 24,
  className,
}: AvatarProps) {
  const isPhoto = avatarKind === "photo";
  const photo = useAvatarPhotoUrl(userId, isPhoto);

  if (isPhoto && photo.data) {
    return (
      <img
        src={photo.data}
        alt={name ? t("shellAvatarOf", { name }) : t("shellAvatar")}
        width={size}
        height={size}
        className={cn("shrink-0 rounded-full object-cover", className)}
        style={{ width: size, height: size }}
      />
    );
  }

  const background =
    avatarKind === "preset" && avatarPreset
      ? presetBackground(avatarPreset)
      : (avatarColor ?? colorForId(userId));

  return (
    <span
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-medium text-white",
        className,
      )}
      style={{
        width: size,
        height: size,
        background,
        fontSize: Math.max(12, Math.round(size * 0.4)),
      }}
      title={name ?? undefined}
    >
      {initialsForName(name)}
    </span>
  );
}
