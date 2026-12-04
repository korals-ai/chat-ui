// The signed-in provider admin's calls to identity (/api/me/provider/*),
// typed from identity's OpenAPI document (src/api/generated/identity.ts).
// The provider's own systems use /api/provider/* with its API key; no page
// here does.
import { getActiveTenantId } from "@/auth/activeTenant";
import { answer, createApiClient } from "@/api/client";
import type { components, paths } from "@/api/generated/identity";
import type { Client } from "openapi-fetch";

type Schemas = components["schemas"];

export type ProviderMe = Schemas["ProviderMeOut"];
export type ProviderFileMeta = Schemas["ProviderFileMeta"];
export type ProviderFileContent = Schemas["ProviderFileContentOut"];
// One row of a file's append-only history; `content: null` is a delete.
export type ProviderFileVersion = Schemas["ProviderFileVersion"];
export type ProviderBrand =
  Schemas["src__routers__provider_self__ProviderBrandBody"];
type ProviderModels = Schemas["src__routers__provider_self__ProviderModelsOut"];
export type ProviderTenantRow = Schemas["TenantModelRow"];
type TenantModels = Schemas["src__routers__provider_self__TenantModelsOut"];
type ProviderTools =
  Schemas["src__routers__provider_tools_routes__ProviderToolsOut"];
type TenantToolRow = Schemas["TenantToolRow"];
type TenantTools =
  Schemas["src__routers__provider_tools_routes__TenantToolsOut"];
export type McpServers = Schemas["McpServersOut"];
export type McpServer = Schemas["McpServerOut"];
export type McpServerCreate = Schemas["McpServerCreateIn"];
type McpServerUpdate = Schemas["McpServerUpdateIn"];
export type PriceExample = Schemas["PriceExampleOut"];
export type PriceChange = Schemas["PriceChangeOut"];
export type ProviderPricing = Schemas["ProviderPricingOut"];
export type PricingChange = Schemas["PricingChangeOut"];
export type CustomerPrices = Schemas["CustomerPricesIn"];
export type PromoGrant = Schemas["PromoGrantOut"];
export type PromoGrantRequest = Schemas["PromoGrantIn"];
export type PromoGrantWrite = Schemas["PromoGrantWriteOut"];

export interface ProviderClient {
  me(): Promise<ProviderMe>;
  getBrand(): Promise<ProviderBrand>;
  putBrand(brand: ProviderBrand): Promise<ProviderBrand>;
  listFiles(): Promise<ProviderFileMeta[]>;
  fileContent(path: string): Promise<ProviderFileContent>;
  putFile(path: string, content: string): Promise<void>;
  deleteFile(path: string): Promise<void>;
  fileHistory(path: string): Promise<ProviderFileVersion[]>;
  restoreFile(path: string, seq: number): Promise<void>;
  getModels(): Promise<ProviderModels>;
  putModelDefaults(models: string[] | null): Promise<ProviderModels>;
  listTenants(): Promise<ProviderTenantRow[]>;
  putTenantModels(
    companyId: string,
    models: string[] | null,
  ): Promise<TenantModels>;
  getTools(): Promise<ProviderTools>;
  putToolDefaults(tools: string[] | null): Promise<ProviderTools>;
  listTenantTools(): Promise<TenantToolRow[]>;
  putTenantTools(
    companyId: string,
    tools: string[] | null,
  ): Promise<TenantTools>;
  listMcpServers(): Promise<McpServers>;
  createMcpServer(body: McpServerCreate): Promise<McpServer>;
  updateMcpServer(id: string, body: McpServerUpdate): Promise<McpServer>;
  deleteMcpServer(id: string): Promise<void>;
  getPricing(): Promise<ProviderPricing>;
  putPricing(prices: CustomerPrices): Promise<PricingChange>;
  listPromoGrants(tenantId: string): Promise<PromoGrant[]>;
  grantPromo(
    tenantId: string,
    request: PromoGrantRequest,
  ): Promise<PromoGrantWrite>;
  reversePromoGrant(
    tenantId: string,
    grantId: string,
    reason: string,
  ): Promise<PromoGrantWrite>;
}

// The door's operations, keyed by the path under /api/me/provider.
type MemberDoor = {
  [P in keyof paths as P extends `/api/me/provider/${infer Rest}`
    ? `/${Rest}`
    : never]: paths[P];
};

function providerClient(api: Client<MemberDoor>): ProviderClient {
  return {
    me: () => answer(api.GET("/me")),
    getBrand: () => answer(api.GET("/brand")),
    putBrand: (brand) => answer(api.PUT("/brand", { body: brand })),
    listFiles: () => answer(api.GET("/files")),
    fileContent: (path) =>
      answer(api.GET("/files/content", { params: { query: { path } } })),
    async putFile(path, content) {
      await api.PUT("/files", { body: { path, content } });
    },
    async deleteFile(path) {
      await api.DELETE("/files", { params: { query: { path } } });
    },
    async fileHistory(path) {
      const history = await answer(
        api.GET("/files/history", { params: { query: { path } } }),
      );
      // Newest first.
      return [...history.versions].sort((a, b) => b.seq - a.seq);
    },
    async restoreFile(path, seq) {
      await api.POST("/files/restore", { body: { path, seq } });
    },
    getModels: () => answer(api.GET("/models")),
    putModelDefaults: (models) =>
      answer(api.PUT("/models/defaults", { body: { models } })),
    listTenants: () => answer(api.GET("/tenants")),
    putTenantModels: (companyId, models) =>
      answer(
        api.PUT("/tenants/{company_id}/models", {
          params: { path: { company_id: companyId } },
          body: { models },
        }),
      ),
    getTools: () => answer(api.GET("/tools")),
    putToolDefaults: (tools) =>
      answer(api.PUT("/tools/defaults", { body: { tools } })),
    listTenantTools: () => answer(api.GET("/tenants/tools")),
    putTenantTools: (companyId, tools) =>
      answer(
        api.PUT("/tenants/{company_id}/tools", {
          params: { path: { company_id: companyId } },
          body: { tools },
        }),
      ),
    listMcpServers: () => answer(api.GET("/mcp-servers")),
    createMcpServer: (body) => answer(api.POST("/mcp-servers", { body })),
    updateMcpServer: (id, body) =>
      answer(
        api.PATCH("/mcp-servers/{server_id}", {
          params: { path: { server_id: id } },
          body,
        }),
      ),
    async deleteMcpServer(id) {
      await api.DELETE("/mcp-servers/{server_id}", {
        params: { path: { server_id: id } },
      });
    },
    getPricing: () => answer(api.GET("/pricing")),
    putPricing: (prices) => answer(api.PUT("/pricing", { body: prices })),
    async listPromoGrants(tenantId) {
      const out = await answer(
        api.GET("/tenants/{tenant_id}/promo-grants", {
          params: { path: { tenant_id: tenantId } },
        }),
      );
      return out.grants;
    },
    grantPromo: (tenantId, body) =>
      answer(
        api.POST("/tenants/{tenant_id}/promo-grants", {
          params: { path: { tenant_id: tenantId } },
          body,
        }),
      ),
    reversePromoGrant: (tenantId, grantId, reason) =>
      answer(
        api.POST("/tenants/{tenant_id}/promo-grants/{grant_id}/reversal", {
          params: { path: { tenant_id: tenantId, grant_id: grantId } },
          body: { reason },
        }),
      ),
  };
}

/** The signed-in admin's bearer (when there is one) and the page's tenant,
 * read at each call. */
export function makeMemberProviderClient(token: string | null): ProviderClient {
  return providerClient(
    createApiClient<MemberDoor>({
      basePath: "/api/me/provider",
      headers: () => {
        const h: Record<string, string> = {};
        if (token) h.Authorization = `Bearer ${token}`;
        const tenantId = getActiveTenantId();
        if (tenantId) h["X-Tenant-Id"] = tenantId;
        return h;
      },
    }),
  );
}
