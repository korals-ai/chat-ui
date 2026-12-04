import { useEffect, useState } from "react";

import { api } from "@/lib/api";
import { resolveSharers, type SharerPerson } from "@/lib/sharePrompt";
import type { CompanyMember } from "@/types";

export function useSharers(ids: readonly string[] | undefined): SharerPerson[] {
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const enabled = !!ids && ids.length > 0;
  const idsKey = enabled ? ids.join(",") : "";

  useEffect(() => {
    if (!idsKey) return;
    let cancelled = false;
    api
      .listCompanyMembers()
      .then((m) => {
        if (!cancelled) setMembers(m);
      })
      .catch(() => {
        // Roster unavailable — fall back to the nameless line; a denial must
        // still render, just without faces.
      });
    return () => {
      cancelled = true;
    };
  }, [idsKey]);

  return enabled ? resolveSharers(ids ?? [], members) : [];
}
