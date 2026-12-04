import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { detectDir } from "@/lib/detectDir";
import type { ProposedRole } from "@/lib/proposeProvider";
import { roleDescription } from "@/lib/roleFileParse";
import { t } from "@/i18n";

/** A proposal card's agent roles: each one's name and description, its
 * whole file folded open to edit, and a remove button. Loaded on its own
 * chunk with the YAML parser, only when a proposal carries roles. */
export default function ProposedRoles({
  roles,
  editable,
  onChange,
}: {
  roles: ProposedRole[];
  editable: boolean;
  onChange: (roles: ProposedRole[]) => void;
}) {
  const setContent = (name: string, content: string) =>
    onChange(roles.map((r) => (r.name === name ? { ...r, content } : r)));
  const remove = (name: string) =>
    onChange(roles.filter((r) => r.name !== name));

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <div className="text-[var(--color-text-dim)]">
        {t("chatKoralRoles", { count: String(roles.length) })}
      </div>
      {roles.length === 0 && (
        <div className="text-[var(--color-text-dim)]">
          {t("chatKoralNoRoles")}
        </div>
      )}
      <ul className="flex flex-col gap-1.5">
        {roles.map((role) => {
          const description = roleDescription(role.content);
          return (
            <li
              key={role.name}
              data-testid="proposal-role"
              className="flex items-start gap-1 rounded-md border border-[var(--color-border)] bg-[var(--color-background)]"
            >
              <details className="min-w-0 flex-1 px-2.5 py-1.5">
                <summary className="cursor-pointer">
                  <span className="font-mono text-[var(--color-text)]">
                    {role.name}
                  </span>
                  <span
                    dir={description ? detectDir(description) : undefined}
                    className="ms-2 text-[var(--color-text-dim)]"
                  >
                    {description ?? t("chatKoralRoleNoDescription")}
                  </span>
                </summary>
                <Textarea
                  aria-label={t("chatKoralRoleFile", { name: role.name })}
                  dir={detectDir(role.content)}
                  value={role.content}
                  readOnly={!editable}
                  onChange={(e) => setContent(role.name, e.target.value)}
                  rows={10}
                  className="mt-1.5 font-mono text-[13px] sm:text-[13px]"
                />
              </details>
              {editable && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  aria-label={t("chatKoralRoleRemove", { name: role.name })}
                  onClick={() => remove(role.name)}
                >
                  <Trash2 size={14} aria-hidden />
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
