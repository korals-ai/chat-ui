// A provider's model and tool grants: which approval-required catalog
// entries the platform lets it offer. What it then turns on for
// its tenants is the provider's own write (Settings → Provider).
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ApiError } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

import type { ProviderModelGrants, ProviderToolGrants } from "./staffApi";
import { ErrorText, StaffSection } from "./staffUi";
import { useStaffClient } from "./useStaffClient";

const APPROVAL = "approval_required";

interface GrantRow {
  id: string;
  label: string;
  policy: string;
  granted: boolean;
}

function GrantsEditor({
  rows,
  saving,
  error,
  onSave,
  testId,
}: {
  rows: GrantRow[];
  saving: boolean;
  error: ApiError | null;
  onSave: (granted: string[]) => void;
  testId: string;
}) {
  const grantable = rows.filter((r) => r.policy === APPROVAL);
  const [picked, setPicked] = useState(
    () => new Set(grantable.filter((r) => r.granted).map((r) => r.id)),
  );

  return (
    <>
      <ul className="mt-3 divide-y divide-[var(--color-border)] text-xs">
        {rows.map((r) => (
          <li
            key={r.id}
            className="flex items-center justify-between gap-3 py-1.5"
          >
            <span className="min-w-0">
              <span dir="auto">{r.label}</span>{" "}
              {r.label !== r.id && (
                <code className="text-[var(--color-text-muted)]" dir="ltr">
                  {r.id}
                </code>
              )}
            </span>
            {r.policy === APPROVAL ? (
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  data-testid={`${testId}-${r.id}`}
                  checked={picked.has(r.id)}
                  onChange={(e) =>
                    setPicked((s) => {
                      const next = new Set(s);
                      if (e.target.checked) next.add(r.id);
                      else next.delete(r.id);
                      return next;
                    })
                  }
                />
                {t("staffGrantGranted")}
              </label>
            ) : (
              <span className="text-[var(--color-text-muted)]">
                {t("staffGrantDefault")}
              </span>
            )}
          </li>
        ))}
      </ul>
      {grantable.length === 0 ? (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("staffGrantNothing")}
        </p>
      ) : (
        <Button
          type="button"
          className="mt-3"
          disabled={saving}
          onClick={() => onSave([...picked].sort())}
        >
          {saving ? t("staffSaving") : t("staffGrantSave")}
        </Button>
      )}
      <ErrorText error={error} />
    </>
  );
}

export function StaffModelGrants({ slug }: { slug: string }) {
  const client = useStaffClient();
  const qc = useQueryClient();
  const key = ["staff", "models", slug] as const;
  const models = useQuery<ProviderModelGrants, ApiError>({
    queryKey: key,
    queryFn: () => client.modelGrants(slug),
    retry: false,
  });
  const save = useMutation<ProviderModelGrants, ApiError, string[]>({
    mutationFn: (m) => client.putModelGrants(slug, m),
    onSuccess: (out) => qc.setQueryData(key, out),
  });
  return (
    <StaffSection title={t("staffModelsTitle")} intro={t("staffModelsIntro")}>
      <ErrorText error={models.error} />
      {models.data && (
        <GrantsEditor
          key={models.data.granted_overrides.join(",")}
          testId="staff-model-grant"
          rows={models.data.catalog.map((m) => ({
            id: m.id,
            label: m.label,
            policy: m.policy,
            granted: m.granted,
          }))}
          saving={save.isPending}
          error={save.error}
          onSave={(m) => save.mutate(m)}
        />
      )}
    </StaffSection>
  );
}

export function StaffToolGrants({ slug }: { slug: string }) {
  const client = useStaffClient();
  const qc = useQueryClient();
  const key = ["staff", "tools", slug] as const;
  const tools = useQuery<ProviderToolGrants, ApiError>({
    queryKey: key,
    queryFn: () => client.toolGrants(slug),
    retry: false,
  });
  const save = useMutation<ProviderToolGrants, ApiError, string[]>({
    mutationFn: (names) => client.putToolGrants(slug, names),
    onSuccess: (out) => qc.setQueryData(key, out),
  });
  return (
    <StaffSection
      title={t("staffToolGrantsTitle")}
      intro={t("staffToolGrantsIntro")}
    >
      <ErrorText error={tools.error} />
      {tools.data && (
        <GrantsEditor
          key={tools.data.granted_overrides.join(",")}
          testId="staff-tool-grant"
          rows={tools.data.catalog.map((tool) => ({
            id: tool.name,
            label: tool.name,
            policy: tool.policy,
            granted: tool.granted,
          }))}
          saving={save.isPending}
          error={save.error}
          onSave={(names) => save.mutate(names)}
        />
      )}
    </StaffSection>
  );
}
