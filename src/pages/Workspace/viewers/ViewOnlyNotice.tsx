import { useEffect, useState } from "react";

import { useSharers } from "@/hooks/useSharers";
import { t } from "@/i18n";
import { api } from "@/lib/api";
import { joinNames } from "@/lib/sharePrompt";

export default function ViewOnlyNotice({ path }: { path: string }) {
  const [sharerIds, setSharerIds] = useState<string[] | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    api
      .getFileSharers(path)
      .then((r) => {
        if (!cancelled) setSharerIds(r.sharers);
      })
      .catch(() => {
        if (!cancelled) setSharerIds([]);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);
  const people = useSharers(sharerIds);
  const names = joinNames(people.map((p) => p.name));

  return (
    <div
      role="status"
      data-testid="view-only-notice"
      className="shrink-0 border-b border-[var(--color-border)] bg-amber-500/10 px-3 py-1.5 text-sm text-amber-600"
    >
      <span>{t("viewersViewOnly")}</span>
      <span className="opacity-80">
        {" "}
        {names
          ? t("viewersViewOnlyNamedOwners", { names })
          : t("viewersViewOnlyOwner")}
      </span>
    </div>
  );
}
