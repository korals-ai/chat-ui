// The provider's two narrowing cascades, as data for ProviderScopeSection:
// models (granted_models / default_models / allowed_models) and tools
// (granted_tools / default_tools / toolspace). Each level picks from what the
// level above granted and can never add to it.
import { t } from "@/i18n";

import type { ProviderClient } from "./providerApi";

export interface ScopeView {
  catalog: { id: string; label: string; granted: boolean }[];
  granted: string[];
  /** The provider's default list; null = every granted entry. */
  defaults: string[] | null;
}

export interface ScopeTenantRow {
  id: string;
  name: string | null;
  /** The team's own list; null = it inherits the defaults. */
  override: string[] | null;
}

export interface ProviderScope {
  key: "models" | "tools";
  load(): Promise<ScopeView>;
  saveDefaults(list: string[] | null): Promise<ScopeView>;
  listTenants(): Promise<ScopeTenantRow[]>;
  saveTenant(tenantId: string, list: string[] | null): Promise<unknown>;
  copy: {
    title: string;
    intro: string;
    notGranted: (names: string) => string;
    saveDefaults: string;
    useAllGranted: string;
    defaultsReset: string;
    defaultsSaved: string;
    overrideCount: (n: number) => string;
    overrideCleared: (team: string) => string;
    overrideSaved: (team: string) => string;
  };
}

export function modelsScope(client: ProviderClient): ProviderScope {
  const view = (m: Awaited<ReturnType<ProviderClient["getModels"]>>) => ({
    catalog: m.catalog.map((e) => ({
      id: e.id,
      label: e.label,
      granted: e.granted,
    })),
    granted: m.granted_models,
    defaults: m.default_models,
  });
  return {
    key: "models",
    load: async () => view(await client.getModels()),
    saveDefaults: async (list) => view(await client.putModelDefaults(list)),
    listTenants: async () =>
      (await client.listTenants()).map((r) => ({
        id: r.company_id,
        name: r.name,
        override: r.allowed_models,
      })),
    saveTenant: (id, list) => client.putTenantModels(id, list),
    copy: {
      title: t("consoleModelsTitle"),
      intro: t("consoleModelsIntro"),
      notGranted: (models) => t("consoleModelsNotGranted", { models }),
      saveDefaults: t("consoleModelsSaveDefaults"),
      useAllGranted: t("consoleModelsUseAllGranted"),
      defaultsReset: t("consoleModelsDefaultsReset"),
      defaultsSaved: t("consoleModelsDefaultsSaved"),
      overrideCount: (n) =>
        t(
          n === 1
            ? "consoleModelsOverrideCount_one"
            : "consoleModelsOverrideCount_other",
          { n },
        ),
      overrideCleared: (team) => t("consoleModelsOverrideCleared", { team }),
      overrideSaved: (team) => t("consoleModelsOverrideSaved", { team }),
    },
  };
}

export function toolsScope(client: ProviderClient): ProviderScope {
  const view = (m: Awaited<ReturnType<ProviderClient["getTools"]>>) => ({
    catalog: m.catalog.map((e) => ({
      id: e.name,
      label: e.name,
      granted: e.granted,
    })),
    granted: m.granted_tools,
    defaults: m.default_tools,
  });
  return {
    key: "tools",
    load: async () => view(await client.getTools()),
    saveDefaults: async (list) => view(await client.putToolDefaults(list)),
    listTenants: async () =>
      (await client.listTenantTools()).map((r) => ({
        id: r.company_id,
        name: r.name,
        override: r.toolspace,
      })),
    saveTenant: (id, list) => client.putTenantTools(id, list),
    copy: {
      title: t("consoleToolsTitle"),
      intro: t("consoleToolsIntro"),
      notGranted: (tools) => t("consoleToolsNotGranted", { tools }),
      saveDefaults: t("consoleToolsSaveDefaults"),
      useAllGranted: t("consoleToolsUseAllGranted"),
      defaultsReset: t("consoleToolsDefaultsReset"),
      defaultsSaved: t("consoleToolsDefaultsSaved"),
      overrideCount: (n) =>
        t(
          n === 1
            ? "consoleToolsOverrideCount_one"
            : "consoleToolsOverrideCount_other",
          { n },
        ),
      overrideCleared: (team) => t("consoleToolsOverrideCleared", { team }),
      overrideSaved: (team) => t("consoleToolsOverrideSaved", { team }),
    },
  };
}
