import { intlLocale } from "@/i18n";
import type { CompanyMember } from "@/types";

export interface SharerPerson {
  id: string;
  name: string;
  avatarKind?: string;
  avatarColor?: string | null;
  avatarPreset?: string | null;
}

export function resolveSharers(
  ids: readonly string[],
  members: readonly CompanyMember[],
): SharerPerson[] {
  const byId = new Map(members.map((m) => [m.id, m]));
  const out: SharerPerson[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    const m = byId.get(id);
    if (!m) continue;
    seen.add(id);
    out.push({
      id: m.id,
      name: (m.name && m.name.trim()) || m.email,
      avatarKind: m.avatar_kind,
      avatarColor: m.avatar_color,
      avatarPreset: m.avatar_preset,
    });
  }
  return out;
}

export function joinNames(names: readonly string[]): string {
  return new Intl.ListFormat(intlLocale() ?? "en", {
    type: "disjunction",
  }).format(names);
}
