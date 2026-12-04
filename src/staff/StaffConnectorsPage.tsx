// Platform connectors: one account every tenant of every provider acts as
// when it has none of its own. The same rows and form
// a provider admin shares through, on the staff door.
import { t } from "@/i18n";
import ProviderConnectorsSection from "@/pages/Settings/ProviderConnectorsSection";
import type { SharedConnectorsDoor } from "@/pages/Settings/sharedConnectorsDoor";

function platformShareDoor(): SharedConnectorsDoor {
  return {
    door: "/api/platform/connectors",
    title: t("staffConnectorsTitle"),
    intro: t("staffConnectorsIntro"),
    audience: t("staffConnectorsAudience"),
    notShared: t("staffConnectorsNotShared"),
    sharedAll: t("staffConnectorsShared"),
    sharedAllAs: (account) => t("staffConnectorsSharedAs", { account }),
    warning: (oauth, name) =>
      t(
        oauth
          ? "staffConnectorsWarningOAuth"
          : "staffConnectorsWarningCredentials",
        {
          name,
        },
      ),
    acknowledge: t("staffConnectorsAcknowledge"),
  };
}

export function StaffConnectorsPage() {
  return <ProviderConnectorsSection share={platformShareDoor()} />;
}
