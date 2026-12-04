import { runtimeConfig, type RuntimeConfig } from "@/lib/runtimeConfig";

type GridFeatures = {
  /** Enterprise modules + integrated charts + column chooser + AI entry. */
  pro: boolean;
  /** AI Toolkit (schema -> GridState); only with the pro grid. */
  ai: boolean;
};

/**
 * Pure decision for tests. Both switches are the provider's brand data
 * (`brand.ui.proGrid`, `brand.ui.aiToolkit`), so one image serves providers
 * with different feature sets; the AI Toolkit needs the pro grid.
 */
export function gridFeaturesFor(cfg: RuntimeConfig | null): GridFeatures {
  if (!cfg) return { pro: false, ai: false };
  const pro = cfg.ui.proGrid;
  return { pro, ai: pro && cfg.ui.aiToolkit };
}

export function currentGridFeatures(): GridFeatures {
  return gridFeaturesFor(runtimeConfig());
}

let modulesPromise: Promise<void> | null = null;

/**
 * Load and register the enterprise + charts + AI modules. The heavy packages
 * live in `proGridEnterprise` behind a dynamic import, so an install that is
 * not entitled to them never downloads that chunk and keeps the community grid.
 */
export function loadProGridModules(): Promise<void> {
  if (!currentGridFeatures().pro) return Promise.resolve();
  modulesPromise ??= import("./proGridEnterprise").then(
    ({ registerProGridModules }) =>
      registerProGridModules(runtimeConfig()?.ui.agGridLicense),
  );
  return modulesPromise;
}
