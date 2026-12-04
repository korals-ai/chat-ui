// The staff site's calls to identity's /api/platform door, typed from
// identity's OpenAPI document (src/api/generated/identity.ts). Every call
// carries the platform login client's bearer; identity checks the person's
// platform role on each one.
import type { Client } from "openapi-fetch";

import { answer, createApiClient } from "@/api/client";
import type { components, paths } from "@/api/generated/identity";
import type { InstructionFilesClient } from "@/pages/ProviderConsole/instructionFilesClient";

type Schemas = components["schemas"];

export type StaffMe = Schemas["ConsolePersonOut"];
export type StaffMember = Schemas["StaffOut"];
export type Provider = Schemas["ProviderOut"];
export type ProviderCreate = Schemas["ProviderCreateIn"];
export type ProviderPatch = Schemas["ProviderPatchIn"];
export type IssuerWrite = Schemas["ProviderIssuerIn"];
export type ProviderModelGrants =
  Schemas["src__routers__providers_admin_routes__ProviderModelsOut"];
export type ProviderToolGrants =
  Schemas["src__routers__providers_admin_routes__ProviderToolsOut"];
export type OfferedTool =
  Schemas["src__routers__providers_admin_routes__CatalogToolOut"];
export type CredentialStatus = Schemas["ProviderCredentialStatusOut"];
export type MintedCredential = Schemas["ProviderCredentialMintOut"];
export type ProviderFont = Schemas["ProviderFontOut"];
type InstructionFileVersion = Schemas["ProviderFileVersion"];

/** The tool policies the catalog takes (identity's scoping.Offering). */
export const TOOL_POLICIES = ["default_granted", "approval_required"] as const;

// The door's operations, keyed by the path under /api/platform.
type PlatformDoor = {
  [P in keyof paths as P extends `/api/platform/${infer Rest}`
    ? `/${Rest}`
    : never]: paths[P];
};

export interface StaffClient {
  me(): Promise<StaffMe>;
  listStaff(): Promise<StaffMember[]>;
  grantStaff(email: string): Promise<StaffMember>;
  revokeStaff(personId: string): Promise<void>;
  listProviders(): Promise<Provider[]>;
  createProvider(body: ProviderCreate): Promise<Provider>;
  patchProvider(slug: string, body: ProviderPatch): Promise<Provider>;
  addIssuer(slug: string, body: IssuerWrite): Promise<Provider>;
  removeIssuer(slug: string, issuerId: string): Promise<Provider>;
  modelGrants(slug: string): Promise<ProviderModelGrants>;
  putModelGrants(slug: string, models: string[]): Promise<ProviderModelGrants>;
  toolGrants(slug: string): Promise<ProviderToolGrants>;
  putToolGrants(slug: string, tools: string[]): Promise<ProviderToolGrants>;
  offeredTools(): Promise<OfferedTool[]>;
  toolRoster(): Promise<string[]>;
  offerTool(name: string, policy: string): Promise<OfferedTool>;
  withdrawTool(name: string): Promise<void>;
  credential(slug: string): Promise<CredentialStatus>;
  mintCredential(slug: string, label: string | null): Promise<MintedCredential>;
  revokeCredential(slug: string): Promise<void>;
  fonts(slug: string): Promise<ProviderFont[]>;
  uploadFont(slug: string, file: File): Promise<ProviderFont>;
  deleteFont(slug: string, fontId: string): Promise<void>;
  providerFiles(slug: string): InstructionFilesClient;
  platformFiles(): InstructionFilesClient;
}

function newestFirst(
  versions: InstructionFileVersion[],
): InstructionFileVersion[] {
  return [...versions].sort((a, b) => b.seq - a.seq);
}

function staffClient(api: Client<PlatformDoor>): StaffClient {
  return {
    me: () => answer(api.GET("/me")),
    listStaff: () => answer(api.GET("/staff")),
    grantStaff: (email) => answer(api.POST("/staff", { body: { email } })),
    async revokeStaff(personId) {
      await api.DELETE("/staff/{person_id}", {
        params: { path: { person_id: personId } },
      });
    },
    listProviders: () => answer(api.GET("/providers")),
    createProvider: (body) => answer(api.POST("/providers", { body })),
    patchProvider: (slug, body) =>
      answer(
        api.PATCH("/providers/{slug}", { params: { path: { slug } }, body }),
      ),
    addIssuer: (slug, body) =>
      answer(
        api.POST("/providers/{slug}/issuers", {
          params: { path: { slug } },
          body,
        }),
      ),
    removeIssuer: (slug, issuerId) =>
      answer(
        api.DELETE("/providers/{slug}/issuers/{issuer_id}", {
          params: { path: { slug, issuer_id: issuerId } },
        }),
      ),
    modelGrants: (slug) =>
      answer(
        api.GET("/providers/{slug}/models", { params: { path: { slug } } }),
      ),
    putModelGrants: (slug, models) =>
      answer(
        api.PUT("/providers/{slug}/models/grants", {
          params: { path: { slug } },
          body: { models },
        }),
      ),
    toolGrants: (slug) =>
      answer(
        api.GET("/providers/{slug}/tools", { params: { path: { slug } } }),
      ),
    putToolGrants: (slug, tools) =>
      answer(
        api.PUT("/providers/{slug}/tools/grants", {
          params: { path: { slug } },
          body: { tools },
        }),
      ),
    offeredTools: () => answer(api.GET("/tools")),
    toolRoster: () => answer(api.GET("/tools/roster")),
    offerTool: (name, policy) =>
      answer(
        api.PUT("/tools/{name}", {
          params: { path: { name } },
          body: { policy },
        }),
      ),
    async withdrawTool(name) {
      await api.DELETE("/tools/{name}", { params: { path: { name } } });
    },
    credential: (slug) =>
      answer(
        api.GET("/providers/{slug}/credential", { params: { path: { slug } } }),
      ),
    mintCredential: (slug, label) =>
      answer(
        api.POST("/providers/{slug}/credential", {
          params: { path: { slug } },
          body: label ? { label } : null,
        }),
      ),
    async revokeCredential(slug) {
      await api.DELETE("/providers/{slug}/credential", {
        params: { path: { slug } },
      });
    },
    fonts: (slug) =>
      answer(
        api.GET("/providers/{slug}/fonts", { params: { path: { slug } } }),
      ),
    uploadFont(slug, file) {
      const form = new FormData();
      form.append("file", file);
      return answer(
        api.POST("/providers/{slug}/fonts", {
          params: { path: { slug } },
          // A multipart body, sent as the FormData itself: openapi-fetch
          // leaves its Content-Type to the browser (with the boundary).
          body: form as unknown as { file: string },
          bodySerializer: (body) => body as unknown as FormData,
        }),
      );
    },
    async deleteFont(slug, fontId) {
      await api.DELETE("/providers/{slug}/fonts/{font_id}", {
        params: { path: { slug, font_id: fontId } },
      });
    },
    providerFiles: (slug) => ({
      scope: ["staff", "provider-files", slug],
      listFiles: () =>
        answer(
          api.GET("/providers/{slug}/files", { params: { path: { slug } } }),
        ),
      fileContent: (path) =>
        answer(
          api.GET("/providers/{slug}/files/content", {
            params: { path: { slug }, query: { path } },
          }),
        ),
      async putFile(path, content) {
        await api.PUT("/providers/{slug}/files", {
          params: { path: { slug } },
          body: { path, content },
        });
      },
      async deleteFile(path) {
        await api.DELETE("/providers/{slug}/files", {
          params: { path: { slug }, query: { path } },
        });
      },
      async fileHistory(path) {
        const h = await answer(
          api.GET("/providers/{slug}/files/history", {
            params: { path: { slug }, query: { path } },
          }),
        );
        return newestFirst(h.versions);
      },
      async restoreFile(path, seq) {
        await api.POST("/providers/{slug}/files/restore", {
          params: { path: { slug } },
          body: { path, seq },
        });
      },
    }),
    platformFiles: () => ({
      scope: ["staff", "platform-files"],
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
        const h = await answer(
          api.GET("/files/history", { params: { query: { path } } }),
        );
        return newestFirst(h.versions);
      },
      async restoreFile(path, seq) {
        await api.POST("/files/restore", { body: { path, seq } });
      },
    }),
  };
}

/** The staff door, signed with the platform login client's access token,
 * read at each call (a renewed token applies to the next one). */
export function makeStaffClient(token: () => string | null): StaffClient {
  return staffClient(
    createApiClient<PlatformDoor>({
      basePath: "/api/platform",
      headers: () => {
        const h: Record<string, string> = {};
        const bearer = token();
        if (bearer) h.Authorization = `Bearer ${bearer}`;
        return h;
      },
    }),
  );
}
