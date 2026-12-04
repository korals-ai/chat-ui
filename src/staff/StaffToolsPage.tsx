// The platform tool catalog: which roster tools the platform
// offers at all, and whether a provider gets each by default or by grant.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ApiError } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

import { TOOL_POLICIES, type OfferedTool } from "./staffApi";
import { fieldClass } from "./staffForm";
import { ErrorText, Field, StaffSection } from "./staffUi";
import { useStaffClient } from "./useStaffClient";

const offeredKey = ["staff", "tools", "offered"] as const;
const rosterKey = ["staff", "tools", "roster"] as const;

function policyLabel(policy: string): string {
  return policy === "approval_required"
    ? t("staffToolsPolicyApproval")
    : t("staffToolsPolicyDefault");
}

export function StaffToolsPage() {
  const client = useStaffClient();
  const qc = useQueryClient();
  const offered = useQuery<OfferedTool[], ApiError>({
    queryKey: offeredKey,
    queryFn: () => client.offeredTools(),
    retry: false,
  });
  const roster = useQuery<string[], ApiError>({
    queryKey: rosterKey,
    queryFn: () => client.toolRoster(),
    retry: false,
  });
  const refresh = () => void qc.invalidateQueries({ queryKey: offeredKey });
  const offer = useMutation<
    OfferedTool,
    ApiError,
    { name: string; policy: string }
  >({
    mutationFn: ({ name, policy }) => client.offerTool(name, policy),
    onSuccess: refresh,
  });
  const withdraw = useMutation<void, ApiError, string>({
    mutationFn: (name) => client.withdrawTool(name),
    onSuccess: refresh,
  });
  const [name, setName] = useState("");
  const [policy, setPolicy] = useState<string>(TOOL_POLICIES[0]);
  const busy = offer.isPending || withdraw.isPending;
  const offeredNames = new Set((offered.data ?? []).map((o) => o.name));
  const offerable = (roster.data ?? []).filter((n) => !offeredNames.has(n));

  return (
    <>
      <h1 className="text-lg font-medium">{t("staffToolsTitle")}</h1>
      <StaffSection title={t("staffToolsOffered")} intro={t("staffToolsIntro")}>
        <ErrorText error={offered.error} />
        {offered.data && offered.data.length === 0 && (
          <p className="mt-3 text-xs text-[var(--color-text-muted)]">
            {t("staffToolsNone")}
          </p>
        )}
        {offered.data && offered.data.length > 0 && (
          <ul className="mt-3 divide-y divide-[var(--color-border)] text-xs">
            {offered.data.map((o) => (
              <li
                key={o.name}
                data-testid={`staff-tool-${o.name}`}
                className="flex flex-wrap items-center justify-between gap-2 py-1.5"
              >
                <code dir="ltr">{o.name}</code>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={t("staffToolsPolicy")}
                    className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-xs"
                    value={o.policy}
                    disabled={busy}
                    onChange={(e) =>
                      offer.mutate({ name: o.name, policy: e.target.value })
                    }
                  >
                    {TOOL_POLICIES.map((p) => (
                      <option key={p} value={p}>
                        {policyLabel(p)}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => withdraw.mutate(o.name)}
                  >
                    {t("staffToolsWithdraw")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <ErrorText error={withdraw.error} />
      </StaffSection>
      <StaffSection
        title={t("staffToolsOfferTitle")}
        intro={t("staffToolsOfferIntro")}
      >
        <ErrorText error={roster.error} />
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (name)
              offer.mutate({ name, policy }, { onSuccess: () => setName("") });
          }}
        >
          <Field label={t("staffToolsName")}>
            <select
              className={`${fieldClass} font-mono`}
              value={name}
              onChange={(e) => setName(e.target.value)}
            >
              <option value="">{t("staffToolsPick")}</option>
              {offerable.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("staffToolsPolicy")}>
            <select
              className={fieldClass}
              value={policy}
              onChange={(e) => setPolicy(e.target.value)}
            >
              {TOOL_POLICIES.map((p) => (
                <option key={p} value={p}>
                  {policyLabel(p)}
                </option>
              ))}
            </select>
          </Field>
          <Button type="submit" disabled={busy || !name}>
            {offer.isPending ? t("staffSaving") : t("staffToolsOffer")}
          </Button>
          <ErrorText error={offer.error} />
        </form>
      </StaffSection>
    </>
  );
}
