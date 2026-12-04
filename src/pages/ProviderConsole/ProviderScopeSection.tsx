// One provider-set cascade level (models or tools): the default list every
// team inherits, picked from what the platform granted the provider, and a
// per-team override inside that grant. The two scopes differ only in their
// calls and words (providerScopes.ts).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

import type { ApiError } from "@/api/client";
import type {
  ProviderScope,
  ScopeTenantRow,
  ScopeView,
} from "./providerScopes";

function Checklist({
  granted,
  labels,
  selected,
  onToggle,
  disabled,
  idPrefix,
}: {
  granted: string[];
  labels: Map<string, string>;
  selected: Set<string>;
  onToggle: (id: string) => void;
  disabled: boolean;
  idPrefix: string;
}) {
  return (
    <ul className="mt-2 space-y-1">
      {granted.map((id) => (
        <li key={id}>
          {/* One label around box and text: a single hit target, 44px on touch. */}
          <label
            htmlFor={`${idPrefix}-${id}`}
            className="flex cursor-pointer items-center gap-2 text-xs pointer-coarse:min-h-[44px]"
          >
            <input
              id={`${idPrefix}-${id}`}
              type="checkbox"
              checked={selected.has(id)}
              disabled={disabled}
              onChange={() => onToggle(id)}
            />
            <span className="min-w-0 break-words" dir="auto">
              {labels.get(id) ?? id}{" "}
              {labels.get(id) !== id && (
                <code
                  className="text-caption text-[var(--color-text-muted)]"
                  dir="ltr"
                >
                  {id}
                </code>
              )}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

function toggled(set: Set<string>, id: string): Set<string> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

function TenantRow({
  scope,
  tenant,
  view,
  labels,
  disabled,
  onSaved,
}: {
  scope: ProviderScope;
  tenant: ScopeTenantRow;
  view: ScopeView;
  labels: Map<string, string>;
  disabled: boolean;
  onSaved: (msg: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(
    () => new Set(tenant.override ?? view.granted),
  );
  const copy = scope.copy;

  const save = useMutation<unknown, ApiError, string[] | null>({
    mutationFn: (list) => scope.saveTenant(tenant.id, list),
    onSuccess: (_r, list) => {
      setEditing(false);
      const team = tenant.name ?? tenant.id;
      onSaved(
        list === null ? copy.overrideCleared(team) : copy.overrideSaved(team),
      );
    },
  });

  return (
    <li className="py-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="text-xs font-medium" dir="auto">
            {tenant.name ?? t("consoleUnnamedTeam")}
          </span>{" "}
          <span className="text-caption text-[var(--color-text-muted)]">
            {tenant.override === null
              ? t("consoleModelsInherits")
              : copy.overrideCount(tenant.override.length)}
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="pointer-coarse:min-h-[44px]"
          disabled={disabled}
          aria-expanded={editing}
          onClick={() => {
            setPicked(new Set(tenant.override ?? view.granted));
            setEditing((e) => !e);
          }}
        >
          {editing ? t("consoleCancel") : t("consoleModelsEdit")}
        </Button>
      </div>
      {editing && (
        <div className="mt-2 rounded-md border border-[var(--color-border)] p-2">
          <Checklist
            granted={view.granted}
            labels={labels}
            selected={picked}
            disabled={disabled || save.isPending}
            idPrefix={`${scope.key}-tenant-${tenant.id}`}
            onToggle={(id) => setPicked((p) => toggled(p, id))}
          />
          {save.isError && (
            <p className="mt-2 text-xs text-[var(--color-destructive)]">
              {save.error.detail ?? save.error.message}
            </p>
          )}
          <div className="mt-2 flex gap-2">
            <Button
              type="button"
              size="sm"
              className="pointer-coarse:min-h-[44px]"
              disabled={disabled || save.isPending || picked.size === 0}
              onClick={() =>
                save.mutate(view.granted.filter((id) => picked.has(id)))
              }
            >
              {t("consoleModelsSaveOverride")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="pointer-coarse:min-h-[44px]"
              disabled={disabled || save.isPending}
              onClick={() => save.mutate(null)}
            >
              {t("consoleModelsClearOverride")}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

export function ProviderScopeSection({
  scope,
  disabled = false,
}: {
  scope: ProviderScope;
  disabled?: boolean;
}) {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const viewKey = ["provider-console", scope.key] as const;
  const tenantsKey = ["provider-console", scope.key, "tenants"] as const;
  const copy = scope.copy;

  const view = useQuery<ScopeView, ApiError>({
    queryKey: viewKey,
    queryFn: () => scope.load(),
    retry: false,
  });
  const tenants = useQuery<ScopeTenantRow[], ApiError>({
    queryKey: tenantsKey,
    queryFn: () => scope.listTenants(),
    retry: false,
  });
  const saveDefaults = useMutation<ScopeView, ApiError, string[] | null>({
    mutationFn: (list) => scope.saveDefaults(list),
    onSuccess: (saved, list) => {
      qc.setQueryData(viewKey, saved);
      setPicked(null);
      setNotice(list === null ? copy.defaultsReset : copy.defaultsSaved);
    },
  });

  const data = view.data;
  if (data && data.catalog.length === 0) return null;

  const labels = new Map(
    (data?.catalog ?? []).map((e) => [e.id, e.label] as const),
  );
  const effectiveDefaults = new Set(data?.defaults ?? data?.granted ?? []);
  const selected = picked ?? effectiveDefaults;
  const ungranted = (data?.catalog ?? []).filter((e) => !e.granted);

  return (
    <section
      data-testid={`provider-scope-${scope.key}`}
      className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
    >
      <h2 className="text-sm font-medium">{copy.title}</h2>
      <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
        {copy.intro}
      </p>

      {view.isLoading && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("loading")}
        </p>
      )}
      {view.isError && (
        <p className="mt-3 text-xs text-[var(--color-destructive)]">
          {view.error.detail ?? view.error.message}
        </p>
      )}
      <p
        role="status"
        aria-live="polite"
        className="mt-3 text-xs text-[var(--color-success)] empty:hidden"
      >
        {notice}
      </p>

      {data && (
        <>
          <Checklist
            granted={data.granted}
            labels={labels}
            selected={selected}
            disabled={disabled || saveDefaults.isPending}
            idPrefix={`${scope.key}-default`}
            onToggle={(id) => {
              setNotice(null);
              setPicked(toggled(selected, id));
            }}
          />
          {ungranted.length > 0 && (
            <p className="mt-2 text-caption text-[var(--color-text-muted)]">
              {copy.notGranted(ungranted.map((e) => e.label).join(", "))}
            </p>
          )}
          {saveDefaults.isError && (
            <p className="mt-2 text-xs text-[var(--color-destructive)]">
              {saveDefaults.error.detail ?? saveDefaults.error.message}
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              size="sm"
              className="pointer-coarse:min-h-[44px]"
              disabled={
                disabled || saveDefaults.isPending || selected.size === 0
              }
              onClick={() =>
                saveDefaults.mutate(
                  data.granted.filter((id) => selected.has(id)),
                )
              }
            >
              {copy.saveDefaults}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="pointer-coarse:min-h-[44px]"
              disabled={disabled || saveDefaults.isPending}
              onClick={() => saveDefaults.mutate(null)}
            >
              {copy.useAllGranted}
            </Button>
          </div>

          <h3 className="mt-5 text-xs font-medium">
            {t("consoleModelsPerTeam")}
          </h3>
          {tenants.isLoading && (
            <p className="mt-2 text-xs text-[var(--color-text-muted)]">
              {t("consoleLoadingTeams")}
            </p>
          )}
          {tenants.isError && (
            <p className="mt-2 text-xs text-[var(--color-destructive)]">
              {tenants.error.detail ?? tenants.error.message}
            </p>
          )}
          {tenants.data && tenants.data.length === 0 && (
            <p className="mt-2 text-xs text-[var(--color-text-muted)]">
              {t("consoleNoTeams")}
            </p>
          )}
          {tenants.data && tenants.data.length > 0 && (
            <ul className="mt-1 divide-y divide-[var(--color-border)]">
              {tenants.data.map((row) => (
                <TenantRow
                  key={row.id}
                  scope={scope}
                  tenant={row}
                  view={data}
                  labels={labels}
                  disabled={disabled}
                  onSaved={(msg) => {
                    setNotice(msg);
                    void qc.invalidateQueries({ queryKey: tenantsKey });
                  }}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
