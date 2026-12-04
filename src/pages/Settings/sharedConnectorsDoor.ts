import { t } from "@/i18n";

/** Where a shared connector is saved, and the words for who shares it: a
 * provider admin shares with its provider's tenants, platform staff with
 * every tenant of every provider. */
export interface SharedConnectorsDoor {
  door: string;
  title: string;
  intro: string;
  audience: string;
  notShared: string;
  sharedAll: string;
  sharedAllAs: (account: string) => string;
  warning: (oauth: boolean, name: string) => string;
  acknowledge: string;
}

/** The signed-in provider admin's door (Settings → Provider). */
export function providerShareDoor(): SharedConnectorsDoor {
  return {
    door: "/api/me/provider/connectors",
    title: t("settingsProviderConnectorsTitle"),
    intro: t("settingsProviderConnectorsIntro"),
    audience: t("settingsProviderAudienceAllTenants"),
    notShared: t("settingsProviderNotShared"),
    sharedAll: t("settingsProviderSharedAll"),
    sharedAllAs: (account) => t("settingsProviderSharedAllAs", { account }),
    warning: (oauth, name) =>
      t(
        oauth
          ? "settingsProviderShareWarningOAuth"
          : "settingsProviderShareWarningCredentials",
        { name },
      ),
    acknowledge: t("settingsProviderShareAcknowledge"),
  };
}
