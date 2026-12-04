// Names, app addresses and own domains: the calls behind the names and
// domains panel (Settings -> Provider, Settings -> Team, an app's page).
// Paths and bodies are the identity service's public API; the wire types are identity's OpenAPI document's (src/api/generated/identity.ts).
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";

import type { components } from "@/api/generated/identity";
import { useApiClient, type ApiClient } from "@/auth/apiClient";
import { apiError, type ApiError } from "@/api/client";
import { providerSlug } from "@/lib/runtimeConfig";

type Schemas = components["schemas"];

/** A provider's or a tenant's name: one DNS label, unique per platform
 * (provider) or per provider (tenant); address for provider names only. */
export type AddressName = Schemas["NameOut"];

export type AppAddress = Schemas["AppAddressOut"];

export type AppAddressKind = AppAddress["kind"];

/** A provider claims origin or handover; a tenant handover or app. */
export type DomainPurpose =
  | Schemas["ProviderDomainIn"]["purpose"]
  | Schemas["TenantDomainIn"]["purpose"];

/** An own domain claim: what the owner publishes (records for origin and
 * app, nameservers for a hand-over once known) and how far it got. */
export type DomainClaim = Schemas["DomainOut"];

/** Whose names and domains: the provider this site serves, or a tenant. */
export type Owner =
  | { kind: "provider"; id: string }
  | { kind: "tenant"; id: string };

function ownerBase(owner: Owner): string {
  return owner.kind === "provider"
    ? `/api/me/providers/${encodeURIComponent(owner.id)}`
    : `/api/tenants/${encodeURIComponent(owner.id)}`;
}

/** A refusal the API names: `code` (name_taken, name_in_use, …) and, for
 * name_in_use, the app addresses that still use the name. */
export interface Refusal extends ApiError {
  code?: string;
  addresses?: string[];
}

// The problem shape carries `detail` as a string or as an object with a
// `code` (and, for name_in_use, `addresses`); both are read.
export async function refusalOf(r: Response): Promise<Refusal> {
  let detail: unknown;
  try {
    detail = ((await r.json()) as { detail?: unknown } | null)?.detail;
  } catch {
    /* not JSON */
  }
  if (typeof detail === "string") {
    const e = apiError(r.status, detail) as Refusal;
    if (/^[a-z_]+$/.test(detail)) e.code = detail;
    return e;
  }
  const o =
    typeof detail === "object" && detail !== null
      ? (detail as Record<string, unknown>)
      : {};
  const code = typeof o.code === "string" ? o.code : undefined;
  const message = typeof o.message === "string" ? o.message : code;
  const e = apiError(r.status, message) as Refusal;
  e.code = code;
  if (Array.isArray(o.addresses)) {
    e.addresses = o.addresses.filter((a): a is string => typeof a === "string");
  }
  return e;
}

async function call<T>(
  api: ApiClient,
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: string,
  body?: unknown,
): Promise<T> {
  const r = await api.raw(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw await refusalOf(r);
  if (r.status === 204) return undefined as T;
  const text = await r.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

// ---- The provider this site serves ----------------------------------------

interface MyProviderRow {
  id: string;
  slug: string;
}

/** The id of the provider this site serves, among the caller's own
 * providers (GET /api/me/providers): null when the caller does not own it,
 * since only an owner manages its names and domains. */
export function useThisProviderId(): UseQueryResult<string | null, ApiError> {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery<string | null, ApiError>({
    queryKey: ["me", "providers", "this-id"],
    enabled: auth.isAuthenticated,
    queryFn: async () => {
      const mine = await api.get<MyProviderRow[]>("/api/me/providers");
      const slug = providerSlug();
      const row = mine.find((p) => p.slug === slug);
      if (!row) return null;
      // Owning it but not being told its id is a broken answer, not "not
      // the owner": fail loudly rather than hide the panel.
      if (typeof row.id !== "string" || row.id === "") {
        throw apiError(502, "/api/me/providers names no provider id");
      }
      return row.id;
    },
  });
}

// ---- Names ----------------------------------------------------------------

function namesKey(owner: Owner) {
  return ["addresses", owner.kind, owner.id, "names"] as const;
}

export function useNames(owner: Owner): UseQueryResult<AddressName[], Refusal> {
  const api = useApiClient();
  return useQuery<AddressName[], Refusal>({
    queryKey: namesKey(owner),
    queryFn: async () =>
      (await call<Schemas["NamesOut"]>(api, "GET", `${ownerBase(owner)}/names`))
        .names,
  });
}

export function useAddName(owner: Owner) {
  const api = useApiClient();
  const qc = useQueryClient();
  return useMutation<AddressName, Refusal, string>({
    mutationFn: (name) =>
      call(api, "POST", `${ownerBase(owner)}/names`, { name }),
    onSettled: () => qc.invalidateQueries({ queryKey: namesKey(owner) }),
  });
}

export function useMakeNameMain(owner: Owner) {
  const api = useApiClient();
  const qc = useQueryClient();
  return useMutation<void, Refusal, string>({
    mutationFn: (name) =>
      call(
        api,
        "PUT",
        `${ownerBase(owner)}/names/${encodeURIComponent(name)}/main`,
      ),
    onSettled: () => qc.invalidateQueries({ queryKey: namesKey(owner) }),
  });
}

/** Delete a name. The first call refuses a name app addresses still use
 * (409 name_in_use, with the addresses); the second, after the person saw
 * that list, confirms and deletes them too. */
export function useDeleteName(owner: Owner) {
  const api = useApiClient();
  const qc = useQueryClient();
  return useMutation<void, Refusal, { name: string; confirm: boolean }>({
    mutationFn: ({ name, confirm }) =>
      call(
        api,
        "DELETE",
        `${ownerBase(owner)}/names/${encodeURIComponent(name)}${
          confirm ? "?delete_addresses=true" : ""
        }`,
      ),
    onSettled: () => qc.invalidateQueries({ queryKey: ["addresses"] }),
  });
}

// ---- One app's addresses --------------------------------------------------

function appAddressesKey(appId: string) {
  return ["addresses", "app", appId] as const;
}

export function useAppAddresses(
  appId: string,
): UseQueryResult<AppAddress[], Refusal> {
  const api = useApiClient();
  return useQuery<AppAddress[], Refusal>({
    queryKey: appAddressesKey(appId),
    queryFn: async () =>
      (
        await call<Schemas["AppAddressesOut"]>(
          api,
          "GET",
          `/api/apps/${encodeURIComponent(appId)}/addresses`,
        )
      ).addresses,
  });
}

type AppAddressChange =
  | { op: "add"; host: string }
  | { op: "main"; host: string }
  | { op: "delete"; host: string };

export function useChangeAppAddress(appId: string) {
  const api = useApiClient();
  const qc = useQueryClient();
  const base = `/api/apps/${encodeURIComponent(appId)}/addresses`;
  return useMutation<unknown, Refusal, AppAddressChange>({
    mutationFn: (c) => {
      if (c.op === "add") return call(api, "POST", base, { host: c.host });
      const one = `${base}/${encodeURIComponent(c.host)}`;
      return c.op === "main"
        ? call(api, "PUT", `${one}/main`)
        : call(api, "DELETE", one);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: appAddressesKey(appId) }),
  });
}

// ---- Own domains ----------------------------------------------------------

function domainsKey(owner: Owner) {
  return ["addresses", owner.kind, owner.id, "domains"] as const;
}

/** While a claim waits for its DNS, the list is re-read this often so the
 * status turns "connected" on its own. */
const DOMAIN_POLL_MS = 15_000;

export function isConnected(claim: DomainClaim): boolean {
  return claim.status === "active";
}

function waiting(claim: DomainClaim): boolean {
  return !isConnected(claim) && claim.status !== "removed";
}

export function useDomains(
  owner: Owner,
): UseQueryResult<DomainClaim[], Refusal> {
  const api = useApiClient();
  return useQuery<DomainClaim[], Refusal>({
    queryKey: domainsKey(owner),
    queryFn: async () =>
      (
        await call<Schemas["ProviderDomainsOut"]>(
          api,
          "GET",
          `${ownerBase(owner)}/domains`,
        )
      ).domains,
    refetchInterval: (q) =>
      q.state.data?.some(waiting) ? DOMAIN_POLL_MS : false,
  });
}

export type DomainClaimIn =
  | Schemas["ProviderDomainIn"]
  | Schemas["TenantDomainIn"];

export function useClaimDomain(owner: Owner) {
  const api = useApiClient();
  const qc = useQueryClient();
  return useMutation<DomainClaim, Refusal, DomainClaimIn>({
    mutationFn: (body) =>
      call(api, "POST", `${ownerBase(owner)}/domains`, body),
    onSettled: () => qc.invalidateQueries({ queryKey: domainsKey(owner) }),
  });
}

export function useRemoveDomain(owner: Owner) {
  const api = useApiClient();
  const qc = useQueryClient();
  return useMutation<void, Refusal, string>({
    mutationFn: (id) =>
      call(
        api,
        "DELETE",
        `${ownerBase(owner)}/domains/${encodeURIComponent(id)}`,
      ),
    onSettled: () => qc.invalidateQueries({ queryKey: domainsKey(owner) }),
  });
}

// ---- A hand-over zone's records ---------------------------------------------

/** One record the owner keeps in a handed-over zone (name relative, "" the
 * zone's own name). */
export type ZoneRecord = Schemas["ZoneRecordOut"];

type ZoneRecordIn = Schemas["ZoneRecordIn"];

export type ZoneRecordType = ZoneRecordIn["type"];

export const ZONE_RECORD_TYPES: ZoneRecordType[] = [
  "A",
  "AAAA",
  "CNAME",
  "MX",
  "TXT",
  "CAA",
  "SRV",
];

function zoneRecordsKey(owner: Owner, domainId: string) {
  return ["addresses", owner.kind, owner.id, "records", domainId] as const;
}

function zoneRecordsPath(owner: Owner, domainId: string): string {
  return `${ownerBase(owner)}/domains/${encodeURIComponent(domainId)}/records`;
}

export function useZoneRecords(
  owner: Owner,
  domainId: string,
): UseQueryResult<Schemas["ZoneRecordsOut"], Refusal> {
  const api = useApiClient();
  return useQuery<Schemas["ZoneRecordsOut"], Refusal>({
    queryKey: zoneRecordsKey(owner, domainId),
    queryFn: () => call(api, "GET", zoneRecordsPath(owner, domainId)),
  });
}

type ZoneRecordChange =
  | { op: "add"; record: ZoneRecordIn }
  | { op: "edit"; id: string; ttl: number; values: string[] }
  | { op: "delete"; id: string };

export function useChangeZoneRecord(owner: Owner, domainId: string) {
  const api = useApiClient();
  const qc = useQueryClient();
  const base = zoneRecordsPath(owner, domainId);
  return useMutation<unknown, Refusal, ZoneRecordChange>({
    mutationFn: (c) => {
      if (c.op === "add") return call(api, "POST", base, c.record);
      const one = `${base}/${encodeURIComponent(c.id)}`;
      return c.op === "edit"
        ? call(api, "PUT", one, { ttl: c.ttl, values: c.values })
        : call(api, "DELETE", one);
    },
    onSettled: () =>
      qc.invalidateQueries({ queryKey: zoneRecordsKey(owner, domainId) }),
  });
}

/** The values a person typed, one per line, blanks dropped. */
export function recordValues(text: string): string[] {
  return text
    .split("\n")
    .map((v) => v.trim())
    .filter((v) => v !== "");
}

// ---- Pure helpers (tests/addresses.test.ts) -------------------------------

const LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

/** A name is one DNS label: 1-63 lower-case letters, digits and inner
 * hyphens, never "--" at the third and fourth place (the punycode prefix). */
export function isValidName(name: string): boolean {
  return LABEL.test(name) && name.slice(2, 4) !== "--";
}

const HOST =
  /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;

/** A host typed into a claim, lower-cased and without a scheme, path or
 * trailing dot; null when it is not a host name. */
export function normalizeHost(raw: string): string | null {
  let h = raw.trim().toLowerCase();
  h = h
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\.$/, "");
  return HOST.test(h) ? h : null;
}

/** The refusal codes the panel names in words; any other refusal shows
 * the API's own text. A refused bare domain (an apex cannot hold a CNAME)
 * is answered with the hand-over. */
export const APEX_REFUSALS = new Set(["host_is_apex"]);
