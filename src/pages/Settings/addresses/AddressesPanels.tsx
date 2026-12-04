import { t } from "@/i18n";
import { useThisProviderId } from "@/lib/addresses";

import { DomainsSection } from "./DomainsSection";
import { NamesSection } from "./NamesSection";

/** Settings -> Provider: the names and own domains of the provider this site
 * serves. Only its owner manages them, so nothing shows for anyone else. */
export function ProviderAddressesPanel() {
  const id = useThisProviderId();
  if (id.isError) {
    return (
      <p role="alert" className="mt-4 text-xs text-[var(--color-destructive)]">
        {t("settingsAddrNamesLoadFailed")} {id.error.detail ?? id.error.message}
      </p>
    );
  }
  if (!id.data) return null;
  const owner = { kind: "provider", id: id.data } as const;
  return (
    <>
      <NamesSection owner={owner} />
      <DomainsSection
        owner={owner}
        purposes={["origin", "handover", "apps_only"]}
      />
    </>
  );
}

/** Settings -> Team (its admins): the team's names and its hand-overs. A
 * domain for one app is connected on that app's page. */
export function TeamAddressesPanel({ tenantId }: { tenantId: string }) {
  const owner = { kind: "tenant", id: tenantId } as const;
  return (
    <>
      <NamesSection owner={owner} />
      <DomainsSection owner={owner} purposes={["handover"]} />
    </>
  );
}
