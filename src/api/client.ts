// The one HTTP client over the services' generated OpenAPI types
// (src/api/generated/, from gen_api.sh). Callers pick the headers that
// authenticate them; a failed answer rejects with ApiError.
import createClient, { type Client, type Middleware } from "openapi-fetch";

import { apiBaseUrl } from "@/lib/runtimeConfig";

/** A failed call: message "<status> <detail>", the status, the server's
 * `detail` when it sent one as a string, and its `code` when the detail is
 * the coded shape `{"code", "message"}` (the message is then `detail`, and
 * the whole coded object is `problem`, for a refusal that carries more, such
 * as pending_invites' invites). */
export interface ApiError extends Error {
  status: number;
  detail?: string;
  code?: string;
  problem?: Record<string, unknown>;
}

export function apiError(
  status: number,
  detail?: string,
  code?: string,
): ApiError {
  const e = new Error(`${status} ${detail ?? ""}`.trim()) as ApiError;
  e.status = status;
  e.detail = detail;
  if (code !== undefined) e.code = code;
  return e;
}

/** The ApiError of a failed answer's JSON body (undefined when it was not
 *  JSON): a string detail, or a coded `{"code", "message"}` one. */
export function apiErrorOfBody(status: number, body: unknown): ApiError {
  const d = (body as { detail?: unknown } | null)?.detail;
  if (typeof d === "string") return apiError(status, d);
  if (typeof d === "object" && d !== null && !Array.isArray(d)) {
    const o = d as Record<string, unknown>;
    if (typeof o.code === "string") {
      const message = typeof o.message === "string" ? o.message : undefined;
      const e = apiError(status, message, o.code);
      e.problem = o;
      return e;
    }
  }
  return apiError(status);
}

async function errorOf(response: Response): Promise<ApiError> {
  let body: unknown;
  try {
    body = await response.clone().json();
  } catch {
    /* response wasn't JSON */
  }
  return apiErrorOfBody(response.status, body);
}

interface ApiClientOptions {
  /** Prefix under the API origin that every typed path is relative to. */
  basePath: string;
  /** Read at each request, so a rotated token or a switched tenant applies
   * to the next call. */
  headers: () => Record<string, string>;
}

/** The body of a call's answer. A failed call never resolves here: the
 * client's middleware rejects it with ApiError first. */
export async function answer<T>(
  call: Promise<{ data?: T; error?: unknown }>,
): Promise<T> {
  const { data } = await call;
  return data as T;
}

/** An openapi-fetch client on the runtime API origin. */
export function createApiClient<Paths extends object>({
  basePath,
  headers,
}: ApiClientOptions): Client<Paths> {
  const client = createClient<Paths>({
    baseUrl: `${apiBaseUrl()}${basePath}`,
    // Looked up per call: openapi-fetch would otherwise keep the fetch that
    // was global when the client was made.
    fetch: (request) => globalThis.fetch(request),
  });
  const auth: Middleware = {
    onRequest({ request }) {
      for (const [name, value] of Object.entries(headers())) {
        request.headers.set(name, value);
      }
      return request;
    },
    async onResponse({ response }) {
      if (!response.ok) throw await errorOf(response);
      return response;
    },
  };
  client.use(auth);
  return client;
}
