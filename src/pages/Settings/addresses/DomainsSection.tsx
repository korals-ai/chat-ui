import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { t, type MessageKey } from "@/i18n";
import {
  normalizeHost,
  useClaimDomain,
  useDomains,
  useRemoveDomain,
  type DomainClaim,
  type DomainClaimIn,
  type DomainPurpose,
  type Owner,
} from "@/lib/addresses";

import { ClaimInstructions, ClaimStatus } from "./ClaimInstructions";
import { ZoneRecordsSection } from "./ZoneRecordsSection";
import { isApexRefusal, refusalText } from "./refusalText";

/** What the form offers: a purpose, or a provider's hand-over that serves
 * its teams' apps only (purpose handover with apps_only, no chat or sign-in
 * at the domain itself). */
type ClaimChoice = DomainPurpose | "apps_only";

const PURPOSE_TEXT: Record<
  ClaimChoice,
  { label: MessageKey; hint: MessageKey }
> = {
  origin: {
    label: "settingsAddrPurposeOrigin",
    hint: "settingsAddrPurposeOriginHint",
  },
  handover: {
    label: "settingsAddrPurposeHandover",
    hint: "settingsAddrPurposeHandoverHint",
  },
  apps_only: {
    label: "settingsAddrPurposeAppsOnly",
    hint: "settingsAddrPurposeAppsOnlyHint",
  },
  app: { label: "settingsAddrPurposeApp", hint: "settingsAddrPurposeAppHint" },
};

/** The claim body a choice sends. */
function claimBody(
  choice: ClaimChoice,
  host: string,
  appId?: string,
): DomainClaimIn {
  if (choice === "apps_only")
    return { host, purpose: "handover", apps_only: true };
  if (choice === "app")
    return appId === undefined
      ? { host, purpose: choice }
      : { host, purpose: choice, app_id: appId };
  return { host, purpose: choice };
}

function ClaimRow({ owner, claim }: { owner: Owner; claim: DomainClaim }) {
  const remove = useRemoveDomain(owner);
  return (
    <li className="py-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <code
          dir="ltr"
          translate="no"
          className="min-w-0 flex-1 break-all text-sm"
        >
          {claim.host}
        </code>
        {claim.apps_only && (
          <span className="text-xs text-[var(--color-text-muted)]">
            {t("settingsAddrAppsOnlyTag")}
          </span>
        )}
        <ClaimStatus claim={claim} />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="pointer-coarse:h-[44px]"
          disabled={remove.isPending || claim.status === "removing"}
          onClick={() => remove.mutate(claim.id)}
        >
          {t("settingsAddrRemove")}
        </Button>
      </div>
      <ClaimInstructions claim={claim} />
      {claim.purpose === "handover" && claim.status !== "removing" && (
        <ZoneRecordsSection
          owner={owner}
          domainId={claim.id}
          zone={claim.host}
        />
      )}
      {remove.error && (
        <p
          role="alert"
          className="mt-1 text-xs text-[var(--color-destructive)]"
        >
          {refusalText(remove.error)}
        </p>
      )}
    </li>
  );
}

/** A form to connect one domain for one of `purposes`. A bare domain the
 * API refuses for two records is answered with the hand-over. */
export function ClaimForm({
  owner,
  purposes,
  appId,
}: {
  owner: Owner;
  purposes: ClaimChoice[];
  appId?: string;
}) {
  const claim = useClaimDomain(owner);
  const hostId = useId();
  const [purpose, setPurpose] = useState<ClaimChoice>(purposes[0]!);
  const [draft, setDraft] = useState("");
  const host = normalizeHost(draft);
  const canHandOver =
    purposes.includes("handover") &&
    purpose !== "handover" &&
    purpose !== "apps_only";

  const submit = (p: ClaimChoice) => {
    if (!host) return;
    setPurpose(p);
    claim.mutate(claimBody(p, host, appId), {
      onSuccess: () => setDraft(""),
    });
  };

  return (
    <form
      className="mt-3 flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        submit(purpose);
      }}
    >
      {purposes.length > 1 && (
        <fieldset className="flex flex-col gap-1">
          {purposes.map((p) => (
            <div key={p} className="flex items-start gap-2 text-xs">
              <input
                id={`${hostId}-${p}`}
                type="radio"
                name={`${hostId}-purpose`}
                className="mt-0.5 pointer-coarse:size-5"
                checked={purpose === p}
                onChange={() => {
                  claim.reset();
                  setPurpose(p);
                }}
              />
              <label htmlFor={`${hostId}-${p}`}>
                <span className="font-medium">{t(PURPOSE_TEXT[p].label)}</span>
                <span className="block text-[var(--color-text-muted)]">
                  {t(PURPOSE_TEXT[p].hint)}
                </span>
              </label>
            </div>
          ))}
        </fieldset>
      )}
      {purposes.length === 1 && (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t(PURPOSE_TEXT[purpose].hint)}
        </p>
      )}
      <label htmlFor={hostId} className="text-xs font-medium">
        {t("settingsAddrClaimHostLabel")}
      </label>
      <div className="flex items-center gap-2">
        <Input
          id={hostId}
          dir="ltr"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputMode="url"
          className="w-64"
          placeholder={t("settingsAddrClaimHostPlaceholder")}
          value={draft}
          onChange={(e) => {
            claim.reset();
            setDraft(e.target.value);
          }}
        />
        <Button
          type="submit"
          size="sm"
          className="pointer-coarse:h-[44px]"
          disabled={!host || claim.isPending}
        >
          {t("settingsAddrClaim")}
        </Button>
      </div>
      {draft.trim() !== "" && !host && (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t("settingsAddrClaimHostInvalid")}
        </p>
      )}
      {claim.error && (
        <div role="alert" className="flex flex-col items-start gap-1 text-xs">
          <span className="text-[var(--color-destructive)]">
            {refusalText(claim.error)}
          </span>
          {isApexRefusal(claim.error) && canHandOver && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="pointer-coarse:h-[44px]"
              onClick={() => submit("handover")}
            >
              {t("settingsAddrHandOverInstead")}
            </Button>
          )}
        </div>
      )}
    </form>
  );
}

/** A provider's or a tenant's own domains: the claims, their DNS records or
 * name servers and status, and a form to connect another. */
export function DomainsSection({
  owner,
  purposes,
}: {
  owner: Owner;
  purposes: ClaimChoice[];
}) {
  const domains = useDomains(owner);
  const titleId = useId();
  const shown = (domains.data ?? []).filter(
    (c) =>
      c.status !== "removed" && purposes.includes(c.purpose as ClaimChoice),
  );
  return (
    <section
      aria-labelledby={titleId}
      className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
    >
      <h2 id={titleId} className="text-sm font-medium">
        {t("settingsAddrDomainsTitle")}
      </h2>
      <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
        {owner.kind === "provider"
          ? t("settingsAddrProviderDomainsIntro")
          : t("settingsAddrTeamDomainsIntro")}
      </p>
      {domains.isPending && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("settingsAddrDomainsLoading")}
        </p>
      )}
      {domains.isError && (
        <div role="alert" className="mt-3 flex items-center gap-2 text-xs">
          <span className="text-[var(--color-destructive)]">
            {t("settingsAddrDomainsLoadFailed")}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="pointer-coarse:h-[44px]"
            onClick={() => domains.refetch()}
          >
            {t("retry")}
          </Button>
        </div>
      )}
      {domains.data && shown.length === 0 && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("settingsAddrDomainsEmpty")}
        </p>
      )}
      {shown.length > 0 && (
        <ul className="mt-2 divide-y divide-[var(--color-border)]">
          {shown.map((c) => (
            <ClaimRow key={c.id} owner={owner} claim={c} />
          ))}
        </ul>
      )}
      <ClaimForm owner={owner} purposes={purposes} />
    </section>
  );
}
