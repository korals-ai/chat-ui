import { ModuleRegistry } from "ag-grid-community";
import {
  AiToolkitModule,
  AllEnterpriseModule,
  LicenseManager,
} from "ag-grid-enterprise";
import {
  AgChartsEnterpriseModule,
  LicenseManager as ChartsLicenseManager,
} from "ag-charts-enterprise";

let registered = false;

/**
 * Register the full grid exactly once. Kept in its own module so the ~1.2 MB
 * gzipped enterprise/charts bundle is a separate chunk: providers without the
 * pro grid never fetch it.
 */
export function registerProGridModules(license?: string): void {
  if (registered) return;
  ModuleRegistry.registerModules([
    AllEnterpriseModule.with(AgChartsEnterpriseModule),
    AiToolkitModule,
  ]);
  if (license) {
    LicenseManager.setLicenseKey(license);
    ChartsLicenseManager.setLicenseKey(license);
  }
  registered = true;
}
