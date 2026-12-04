import { t } from "@/i18n";

import type { ProviderTenantRow } from "./providerApi";

export function teamName(tenant: ProviderTenantRow): string {
  return tenant.name ?? t("consoleUnnamedTeam");
}
