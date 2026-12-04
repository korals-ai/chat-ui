import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/Collapsible";
import { Input } from "@/components/ui/Input";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { useApiClient, type ApiError } from "@/auth/apiClient";
import type { Company, PortalState } from "@/auth/types";

const CONNECTOR = "browser";

interface ConnectorOut {
  name: string;
  state: { enabled: boolean; portals?: PortalState[] };
}

interface PortalRow {
  portal_id: string;
  login_url: string;
  username: string;
  password: string;
}

interface Props {
  company: Company;
  requested: string | null;
}

function toRows(portals: PortalState[] | undefined): PortalRow[] {
  return (portals ?? []).map((p) => ({ ...p, password: "" }));
}

const EMPTY_DRAFT: PortalRow = {
  portal_id: "",
  login_url: "",
  username: "",
  password: "",
};

function draftFor(rows: PortalRow[], portalId: string): PortalRow {
  const saved = rows.find((r) => r.portal_id === portalId);
  return saved
    ? { ...saved, password: "" }
    : { ...EMPTY_DRAFT, portal_id: portalId };
}

function siteOf(url: string): string {
  try {
    return new URL(url.trim()).origin;
  } catch {
    return "";
  }
}

export default function PortalsPanel({ company, requested }: Props) {
  const api = useApiClient();
  const qc = useQueryClient();

  const portals = company.connectors?.[CONNECTOR]?.portals;

  const [rows, setRows] = useState<PortalRow[]>(toRows(portals));
  const [draft, setDraft] = useState<PortalRow>(() =>
    draftFor(rows, requested ?? ""),
  );
  const [notice, setNotice] = useState<string | null>(null);

  const save = useMutation<ConnectorOut, ApiError, PortalRow[]>({
    mutationFn: (next) =>
      api.post<ConnectorOut>(
        `/api/tenants/${company.id}/connectors/${CONNECTOR}`,
        {
          portals: next.map((p) => ({
            portal_id: p.portal_id.trim(),
            login_url: p.login_url.trim(),
            username: p.username.trim(),
            password: p.password,
          })),
        },
      ),
    onSuccess: () => {
      setNotice(t("settingsPortalsAppliesNotice"));
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
  });

  const busy = save.isPending;
  const [open, setOpen] = useState(requested !== null);
  const [wasRequested, setWasRequested] = useState(requested);
  if (requested !== wasRequested) {
    setWasRequested(requested);
    if (requested !== null) {
      setOpen(true);
      setDraft(draftFor(rows, requested));
    }
  }
  const requestedRowRef = useRef<HTMLLIElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (requested === null) return;
    (requestedRowRef.current ?? formRef.current)?.scrollIntoView?.({
      block: "nearest",
    });
  }, [requested]);
  const saved = rows.find((r) => r.portal_id === draft.portal_id);
  const replacesSaved = saved !== undefined;
  const needsPassword =
    saved !== undefined && siteOf(saved.login_url) !== siteOf(draft.login_url);
  const countLabel =
    rows.length === 0
      ? t("settingsPortalsNone")
      : t(
          rows.length === 1
            ? "settingsPortalsCount_one"
            : "settingsPortalsCount_other",
          { n: rows.length },
        );

  const addDraft = () => {
    if (!draft.portal_id.trim() || !draft.login_url.trim()) return;
    const next = rows.some((r) => r.portal_id === draft.portal_id)
      ? rows.map((r) => (r.portal_id === draft.portal_id ? draft : r))
      : [...rows, draft];
    setNotice(null);
    save.mutate(next, {
      onSuccess: () => {
        setRows(next.map((r) => ({ ...r, password: "" })));
        setDraft(EMPTY_DRAFT);
      },
    });
  };

  const editRow = (portalId: string) => {
    setDraft(draftFor(rows, portalId));
    setNotice(null);
    save.reset();
    formRef.current?.scrollIntoView?.({ block: "nearest" });
  };

  const removeRow = (portalId: string) => {
    const next = rows.filter((r) => r.portal_id !== portalId);
    setRows(next);
    setNotice(null);
    save.mutate(next);
  };

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      <CollapsibleTrigger
        className="flex w-full items-start justify-between gap-3 p-4 text-start"
        aria-label={t(
          open ? "settingsPortalsCollapse" : "settingsPortalsExpand",
        )}
      >
        <div className="flex min-w-0 items-start gap-2">
          <ChevronRight
            className={cn(
              "ui-flip-rtl mt-0.5 h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform",
              open && "ui-turned",
            )}
            aria-hidden
          />
          <div className="min-w-0">
            <h2 className="text-sm font-medium">{t("settingsPortalsTitle")}</h2>
            {!open && (
              <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                {t("settingsPortalsSummary")}
              </p>
            )}
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-caption font-medium text-[var(--color-text-muted)]">
          {countLabel}
        </span>
      </CollapsibleTrigger>

      <CollapsibleContent className="px-4 pb-4">
        <p className="-mt-1 mb-4 text-xs text-[var(--color-text-muted)]">
          {t("settingsPortalsIntro")}
        </p>
        <div className="space-y-4">
          {rows.length > 0 && (
            <ul className="divide-y divide-[var(--color-border)] rounded border border-[var(--color-border)]">
              {rows.map((r) => (
                <li
                  key={r.portal_id}
                  ref={r.portal_id === requested ? requestedRowRef : undefined}
                  aria-current={
                    r.portal_id === draft.portal_id ? "true" : undefined
                  }
                  className={cn(
                    "flex items-center justify-between gap-2 px-3 py-2 text-xs",
                    r.portal_id === draft.portal_id &&
                      "bg-[var(--color-surface-2)]",
                  )}
                >
                  <span className="min-w-0">
                    <span className="font-medium">{r.portal_id}</span>
                    <span className="ms-2 truncate text-[var(--color-text-muted)]">
                      {t("settingsPortalUserAtUrl", {
                        username: r.username,
                        url: r.login_url,
                      })}
                    </span>
                  </span>
                  <span className="flex shrink-0 gap-3">
                    <button
                      type="button"
                      className="text-caption text-[var(--color-text-muted)] hover:underline"
                      disabled={busy}
                      aria-label={t("settingsPortalEditLabel", {
                        portal: r.portal_id,
                      })}
                      onClick={() => editRow(r.portal_id)}
                    >
                      {t("settingsPortalEdit")}
                    </button>
                    <button
                      type="button"
                      className="text-caption text-red-600 hover:underline"
                      disabled={busy}
                      onClick={() => removeRow(r.portal_id)}
                    >
                      {t("settingsRemove")}
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <form
            ref={formRef}
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              addDraft();
            }}
          >
            <Input
              placeholder={t("settingsPortalIdPlaceholder")}
              value={draft.portal_id}
              onChange={(e) =>
                setDraft({ ...draft, portal_id: e.target.value })
              }
            />
            <Input
              type="url"
              placeholder={t("settingsPortalLoginUrlPlaceholder")}
              value={draft.login_url}
              onChange={(e) =>
                setDraft({ ...draft, login_url: e.target.value })
              }
            />
            <Input
              placeholder={t("settingsPortalUsernamePlaceholder")}
              autoComplete="off"
              value={draft.username}
              onChange={(e) => setDraft({ ...draft, username: e.target.value })}
            />
            <Input
              type="password"
              placeholder={t(
                !replacesSaved
                  ? "settingsPortalPasswordPlaceholder"
                  : needsPassword
                    ? "settingsPortalPasswordNewSitePlaceholder"
                    : "settingsPortalPasswordKeepPlaceholder",
              )}
              required={needsPassword}
              autoComplete="off"
              value={draft.password}
              onChange={(e) => setDraft({ ...draft, password: e.target.value })}
            />
            <div className="flex gap-2 sm:col-span-2">
              <Button
                type="submit"
                disabled={
                  busy ||
                  !draft.portal_id.trim() ||
                  !draft.login_url.trim() ||
                  (needsPassword && draft.password === "")
                }
              >
                {save.isPending
                  ? t("settingsSaving")
                  : replacesSaved
                    ? t("settingsSave")
                    : t("settingsPortalAdd")}
              </Button>
              {replacesSaved && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    setDraft(EMPTY_DRAFT);
                    save.reset();
                  }}
                >
                  {t("settingsCancel")}
                </Button>
              )}
            </div>
          </form>
        </div>

        {notice && (
          <div className="mt-3 rounded bg-green-50 px-3 py-2 text-xs text-green-700 dark:bg-green-950/40 dark:text-green-300">
            {notice}
          </div>
        )}
        {save.error && (
          <div className="mt-3 rounded bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {save.error.detail ?? save.error.message}
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}
