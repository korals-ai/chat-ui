import { useId, useState } from "react";

import { getActiveTenantId } from "@/auth/activeTenant";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { t, type MessageKey } from "@/i18n";
import {
  normalizeHost,
  useAppAddresses,
  useChangeAppAddress,
  useDomains,
  type AppAddress,
  type AppAddressKind,
  type Owner,
} from "@/lib/addresses";
import {
  ClaimInstructions,
  ClaimStatus,
} from "@/pages/Settings/addresses/ClaimInstructions";
import { ClaimForm } from "@/pages/Settings/addresses/DomainsSection";
import { refusalText } from "@/pages/Settings/addresses/refusalText";

const KIND_TEXT: Record<AppAddressKind, MessageKey> = {
  flat: "settingsAddrKindFlat",
  dotted: "settingsAddrKindDotted",
  handover: "settingsAddrKindHandover",
  own: "settingsAddrKindOwn",
};

function AddressRow({
  appId,
  address,
  only,
}: {
  appId: string;
  address: AppAddress;
  only: boolean;
}) {
  const change = useChangeAppAddress(appId);
  return (
    <li className="py-1.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="min-w-0 flex-1">
          <a
            href={`https://${address.host}`}
            target="_blank"
            rel="noreferrer"
            dir="ltr"
            translate="no"
            className="break-all text-[13px] hover:underline"
          >
            {address.host}
          </a>
          <span className="ms-2 text-xs text-[var(--color-text-muted)]">
            {t(KIND_TEXT[address.kind])}
          </span>
          {address.main && (
            <span className="ms-2 rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-caption font-medium text-[var(--color-text-muted)]">
              {t("settingsAddrNameMain")}
            </span>
          )}
        </span>
        {!address.main && (
          <span className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="pointer-coarse:h-[44px]"
              disabled={change.isPending}
              onClick={() => change.mutate({ op: "main", host: address.host })}
            >
              {t("settingsAddrNameMakeMain")}
            </Button>
            {!only && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="pointer-coarse:h-[44px]"
                disabled={change.isPending}
                onClick={() =>
                  change.mutate({ op: "delete", host: address.host })
                }
              >
                {t("settingsAddrNameDelete")}
              </Button>
            )}
          </span>
        )}
      </div>
      {change.error && (
        <p
          role="alert"
          className="mt-1 text-xs text-[var(--color-destructive)]"
        >
          {refusalText(change.error)}
        </p>
      )}
    </li>
  );
}

/** The domains connected for this one app (purpose `app`), with their
 * records and status, and the form to connect another. */
function AppDomains({ owner, appId }: { owner: Owner; appId: string }) {
  const domains = useDomains(owner);
  const mine = (domains.data ?? []).filter(
    (c) => c.purpose === "app" && c.app_id === appId && c.status !== "removed",
  );
  return (
    <div className="mt-2">
      {mine.length > 0 && (
        <ul className="divide-y divide-[var(--color-border)]">
          {mine.map((c) => (
            <li key={c.id} className="py-1.5">
              <div className="flex flex-wrap items-center gap-x-3">
                <code
                  dir="ltr"
                  translate="no"
                  className="break-all text-[13px]"
                >
                  {c.host}
                </code>
                <ClaimStatus claim={c} />
              </div>
              <ClaimInstructions claim={c} />
            </li>
          ))}
        </ul>
      )}
      <ClaimForm owner={owner} purposes={["app"]} appId={appId} />
    </div>
  );
}

/** An app's addresses (Fly.io-style: one app, many hosts, one main): list,
 * add one under a domain its team owns, choose the main, delete all but the
 * last; and a domain of its own by two DNS records. */
export function AppAddresses({ appId }: { appId: string }) {
  const addresses = useAppAddresses(appId);
  const add = useChangeAppAddress(appId);
  const inputId = useId();
  const [draft, setDraft] = useState("");
  const host = normalizeHost(draft);
  const tenantId = getActiveTenantId();

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-[var(--color-text-muted)]">
        {t("settingsAddrAppIntro")}
      </p>
      {addresses.isPending && (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t("settingsAddrAppLoading")}
        </p>
      )}
      {addresses.isError && (
        <div role="alert" className="flex items-center gap-2 text-xs">
          <span className="text-[var(--color-destructive)]">
            {t("settingsAddrAppLoadFailed")}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="pointer-coarse:h-[44px]"
            onClick={() => addresses.refetch()}
          >
            {t("retry")}
          </Button>
        </div>
      )}
      {addresses.data && (
        <ul className="divide-y divide-[var(--color-border)]">
          {addresses.data.map((a) => (
            <AddressRow
              key={a.host}
              appId={appId}
              address={a}
              only={addresses.data.length === 1}
            />
          ))}
        </ul>
      )}
      <form
        className="flex flex-col gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (!host) return;
          add.mutate({ op: "add", host }, { onSuccess: () => setDraft("") });
        }}
      >
        <label htmlFor={inputId} className="text-xs font-medium">
          {t("settingsAddrAppAddLabel")}
        </label>
        <div className="flex items-center gap-2">
          <Input
            id={inputId}
            dir="ltr"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputMode="url"
            className="w-64"
            placeholder={t("settingsAddrAppAddPlaceholder")}
            value={draft}
            onChange={(e) => {
              add.reset();
              setDraft(e.target.value);
            }}
          />
          <Button
            type="submit"
            size="sm"
            className="pointer-coarse:h-[44px]"
            disabled={!host || add.isPending}
          >
            {t("settingsAddrNameAdd")}
          </Button>
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">
          {t("settingsAddrAppAddHint")}
        </p>
        {add.error && (
          <p role="alert" className="text-xs text-[var(--color-destructive)]">
            {refusalText(add.error)}
          </p>
        )}
      </form>
      {tenantId && (
        <AppDomains owner={{ kind: "tenant", id: tenantId }} appId={appId} />
      )}
    </div>
  );
}
