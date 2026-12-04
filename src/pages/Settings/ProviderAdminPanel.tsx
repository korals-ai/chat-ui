import { useMemo } from "react";
import { useAuth } from "react-oidc-context";

import { freshAccessToken } from "@/auth/freshToken";
import { Manager } from "@/pages/ProviderConsole/ProviderConsole";
import { makeMemberProviderClient } from "@/pages/ProviderConsole/providerApi";
import { ProviderAddressesPanel } from "@/pages/Settings/addresses/AddressesPanels";
import ProviderAppsSection from "@/pages/Settings/ProviderAppsSection";
import ProviderConnectorsSection from "@/pages/Settings/ProviderConnectorsSection";
import { providerShareDoor } from "@/pages/Settings/sharedConnectorsDoor";

export default function ProviderAdminPanel() {
  const token = freshAccessToken(useAuth());
  const client = useMemo(() => makeMemberProviderClient(token), [token]);
  return (
    <>
      <Manager client={client} />
      <ProviderConnectorsSection share={providerShareDoor()} />
      <ProviderAppsSection />
      <ProviderAddressesPanel />
    </>
  );
}
