import { Lock } from "lucide-react";

import Avatar from "@/components/Avatar";
import { useSharers } from "@/hooks/useSharers";
import { t } from "@/i18n";
import { joinNames } from "@/lib/sharePrompt";

const AVATAR_CAP = 4;

export default function NoAccessPanel({
  kind,
  sharerIds,
}: {
  kind: "chat" | "file";
  sharerIds: readonly string[] | undefined;
}) {
  const people = useSharers(sharerIds);
  const title =
    kind === "file" ? t("shellNoAccessFileTitle") : t("shellNoAccessChatTitle");
  const first = people[0];
  const reason =
    kind === "file"
      ? t("shellNoAccessFileReason")
      : t("shellNoAccessChatReason");

  return (
    <div className="flex flex-col items-center gap-3.5 px-6 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-amber-500/10 text-amber-500">
        <Lock className="h-7 w-7" />
      </div>
      <p className="text-[17px] font-medium text-[var(--color-text)]">
        {title}
      </p>

      {people.length === 0 ? (
        <p className="max-w-[32ch] text-[13px] text-[var(--color-text-dim)]">
          {reason}
        </p>
      ) : (
        <>
          <p className="max-w-[32ch] text-[13px] text-[var(--color-text-dim)]">
            {reason}
          </p>
          <div className="flex flex-col items-center gap-2">
            <p className="text-caption font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
              {t("shellOwner")}
            </p>
            {people.length === 1 && first ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-2)] py-1 pe-3 ps-1">
                <Avatar
                  userId={first.id}
                  name={first.name}
                  avatarKind={first.avatarKind}
                  avatarColor={first.avatarColor}
                  avatarPreset={first.avatarPreset}
                  size={24}
                />
                <span className="text-sm font-medium text-[var(--color-text)]">
                  {first.name}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-2.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-2)] py-1.5 pe-3.5 ps-1.5">
                <span className="flex">
                  {people.slice(0, AVATAR_CAP).map((p, i) => (
                    <Avatar
                      key={p.id}
                      userId={p.id}
                      name={p.name}
                      avatarKind={p.avatarKind}
                      avatarColor={p.avatarColor}
                      avatarPreset={p.avatarPreset}
                      size={24}
                      className={
                        i > 0
                          ? "-ms-2 ring-2 ring-[var(--color-surface-2)]"
                          : ""
                      }
                    />
                  ))}
                </span>
                <span className="text-[13px] font-medium text-[var(--color-text)]">
                  {joinNames(people.map((p) => p.name))}
                </span>
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
