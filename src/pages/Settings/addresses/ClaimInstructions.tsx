import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import { isConnected, type DomainClaim } from "@/lib/addresses";
import { useCopyToClipboard } from "@/lib/useCopyToClipboard";

function CopyButton({ text }: { text: string }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="h-7 px-2 pointer-coarse:h-[44px]"
      aria-label={isCopied ? t("settingsAddrCopied") : t("settingsAddrCopy")}
      onClick={() => void copyToClipboard(text)}
    >
      {isCopied ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </Button>
  );
}

/** A claim's status in words: connected, waiting for its DNS, or why not. */
export function ClaimStatus({ claim }: { claim: DomainClaim }) {
  let text: string;
  let tone = "text-[var(--color-text-muted)]";
  if (isConnected(claim)) {
    text = t("settingsAddrStatusConnected");
    tone = "text-[var(--color-positive)]";
  } else if (claim.status === "removing") {
    text = t("settingsAddrStatusRemoving");
  } else if (claim.last_error) {
    text = t("settingsAddrStatusFailed", { reason: claim.last_error });
    tone = "text-[var(--color-destructive)]";
  } else {
    text = t("settingsAddrStatusWaiting");
  }
  return (
    <span role="status" dir="auto" className={`text-xs ${tone}`}>
      {text}
    </span>
  );
}

/** What the person publishes for an open claim: the two CNAME records
 * (an address or one app) or the NS record's name servers (a hand-over). */
export function ClaimInstructions({ claim }: { claim: DomainClaim }) {
  if (isConnected(claim)) return null;
  if (claim.purpose === "handover") {
    const servers = claim.nameservers ?? [];
    return (
      <div className="mt-2 text-xs">
        <p className="text-[var(--color-text-muted)]">
          {t("settingsAddrNameserversIntro", { host: claim.host })}
        </p>
        {servers.length === 0 ? (
          <p className="mt-1 text-[var(--color-text-muted)]">
            {t("settingsAddrNameserversPending")}
          </p>
        ) : (
          <ul className="mt-1 flex flex-col gap-0.5" aria-label="NS">
            {servers.map((ns) => (
              <li key={ns} className="flex items-center gap-1">
                <code dir="ltr" translate="no" className="break-all">
                  {ns}
                </code>
                <CopyButton text={ns} />
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  if (claim.records.length === 0) return null;
  return (
    <div className="mt-2 text-xs">
      <p className="text-[var(--color-text-muted)]">
        {t("settingsAddrRecordsIntro", { host: claim.host })}
      </p>
      <div className="mt-1 overflow-x-auto">
        <table className="w-full border-collapse text-start">
          <thead>
            <tr className="text-[var(--color-text-muted)]">
              <th className="py-1 pe-3 text-start font-medium">
                {t("settingsAddrRecordName")}
              </th>
              <th className="py-1 pe-3 text-start font-medium">
                {t("settingsAddrRecordType")}
              </th>
              <th className="py-1 text-start font-medium">
                {t("settingsAddrRecordValue")}
              </th>
            </tr>
          </thead>
          <tbody>
            {claim.records.map((r) => (
              <tr key={`${r.name} ${r.type}`} className="align-top">
                <td className="py-1 pe-3">
                  <span className="flex items-center gap-1">
                    <code dir="ltr" translate="no" className="break-all">
                      {r.name}
                    </code>
                    <CopyButton text={r.name} />
                  </span>
                </td>
                <td className="py-1 pe-3">
                  <code dir="ltr">{r.type}</code>
                </td>
                <td className="py-1">
                  <span className="flex items-center gap-1">
                    <code dir="ltr" translate="no" className="break-all">
                      {r.value}
                    </code>
                    <CopyButton text={r.value} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
