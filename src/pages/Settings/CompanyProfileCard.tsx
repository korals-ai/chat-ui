import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import type { Company } from "@/auth/types";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

export default function CompanyProfileCard({
  company,
  isAdmin,
}: {
  company: Company;
  isAdmin: boolean;
}) {
  const api = useApiClient();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(company.name ?? "");

  const rename = useMutation<unknown, ApiError, string>({
    mutationFn: (company_name) =>
      api.patch("/api/tenants/me", { company_name }),
    onSuccess: () => {
      setEditing(false);
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
  });

  const startEditing = () => {
    rename.reset();
    setName(company.name ?? "");
    setEditing(true);
  };

  const canSave = name.trim().length > 0 && !rename.isPending;

  if (editing) {
    return (
      <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <h3 className="mb-2 font-display text-sm font-medium text-[var(--color-text)]">
          {t("settingsCompanyNameTitle")}
        </h3>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSave) rename.mutate(name.trim());
          }}
        >
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={200}
            placeholder={t("settingsCompanyNamePlaceholder")}
            className="w-full min-w-0 flex-1 rounded border border-[var(--color-border)] bg-transparent px-3 py-1.5 text-[16px] sm:text-sm"
          />
          <Button type="submit" size="sm" disabled={!canSave}>
            {rename.isPending ? t("settingsSaving") : t("settingsSave")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={rename.isPending}
            onClick={() => setEditing(false)}
          >
            {t("settingsCancel")}
          </Button>
        </form>
        {rename.error && (
          <p className="mt-2 text-xs text-red-600">
            {rename.error.detail ?? t("settingsCompanyNameSaveFailed")}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="min-w-0">
        <h3 className="font-display text-sm font-medium text-[var(--color-text)]">
          {t("settingsCompanyNameTitle")}
        </h3>
        <p className="mt-0.5 truncate text-sm text-[var(--color-text-muted)]">
          {company.name ? (
            <bdi>{company.name}</bdi>
          ) : (
            <span className="italic">{t("settingsCompanyNameNotSet")}</span>
          )}
        </p>
      </div>
      {isAdmin && (
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 gap-1.5"
          onClick={startEditing}
        >
          <Pencil className="h-3.5 w-3.5" />
          {company.name
            ? t("settingsCompanyRename")
            : t("settingsCompanySetName")}
        </Button>
      )}
    </div>
  );
}
