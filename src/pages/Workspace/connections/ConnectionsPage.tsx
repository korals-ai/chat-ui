import { useMe } from "@/auth/useMe";
import { t } from "@/i18n";
import ConnectorsPanel from "@/pages/Workspace/connections/ConnectorsPanel";
import PortalsPanel from "@/pages/Workspace/connections/PortalsPanel";
import TenantConnectorsPanel from "@/pages/Workspace/connections/TenantConnectorsPanel";

import { PageFrame } from "../PageFrame";

export function ConnectionsPage({
  connector,
  portal,
}: {
  connector: string | null;
  portal: string | null;
}) {
  const me = useMe();
  const company = me.data?.company ?? null;
  const isAdmin = me.data?.role === "admin";
  return (
    <PageFrame
      testId="connections-page"
      title={t("connections")}
      scope={t("connectionsScope")}
      description={t("connectionsDescription")}
    >
      {company ? (
        <>
          <ConnectorsPanel
            requested={connector}
            isAdmin={isAdmin}
            tenantId={company.id}
            tenantName={company.name ?? t("settingsYourTeamFallback")}
          />
          <TenantConnectorsPanel tenantId={company.id} isAdmin={isAdmin} />
          <PortalsPanel company={company} requested={portal} />
        </>
      ) : me.isFetched ? (
        <p className="text-[13px] text-[var(--color-text-dim)]">
          {t("connectionsNoCompany")}
        </p>
      ) : null}
    </PageFrame>
  );
}
