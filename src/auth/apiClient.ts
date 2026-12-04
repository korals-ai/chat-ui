import { useMemo } from "react";
import { useAuth } from "react-oidc-context";

import { apiErrorOfBody } from "@/api/client";
import { freshAccessToken } from "@/auth/freshToken";
import { apiBaseUrl } from "@/lib/runtimeConfig";
import { getActiveTenantId } from "./activeTenant";

export function resolveApiUrl(path: string): string {
  const p = path.startsWith("/") ? path : `/api/${path}`;
  return `${apiBaseUrl()}${p}`;
}

export type { ApiError } from "@/api/client";

export interface ApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
  patch<T>(path: string, body: unknown): Promise<T>;
  put<T>(path: string, body: unknown): Promise<T>;
  del<T>(path: string): Promise<T>;
  sendForm<T>(method: "POST" | "PUT", path: string, form: FormData): Promise<T>;
  raw(path: string, init?: RequestInit): Promise<Response>;
}

export function useApiClient(): ApiClient {
  const token = freshAccessToken(useAuth());

  return useMemo<ApiClient>(() => {
    function headers(extra?: Record<string, string>): HeadersInit {
      const h: Record<string, string> = {
        "Content-Type": "application/json",
        ...(extra ?? {}),
      };
      if (token) h.Authorization = `Bearer ${token}`;
      const tenantId = getActiveTenantId();
      if (tenantId) h["X-Tenant-Id"] = tenantId;
      return h;
    }

    async function raw(path: string, init?: RequestInit): Promise<Response> {
      const r = await fetch(resolveApiUrl(path), {
        ...init,
        headers: { ...headers(), ...(init?.headers ?? {}) },
      });
      return r;
    }

    async function parse<T>(r: Response): Promise<T> {
      if (!r.ok) {
        let body: unknown;
        try {
          body = await r.json();
        } catch {
          /* response wasn't JSON */
        }
        throw apiErrorOfBody(r.status, body);
      }
      if (r.status === 204) return undefined as T;
      return r.json();
    }

    return {
      async get<T>(path: string): Promise<T> {
        return parse<T>(await raw(path, { method: "GET" }));
      },
      async post<T>(path: string, body: unknown): Promise<T> {
        return parse<T>(
          await raw(path, { method: "POST", body: JSON.stringify(body) }),
        );
      },
      async patch<T>(path: string, body: unknown): Promise<T> {
        return parse<T>(
          await raw(path, { method: "PATCH", body: JSON.stringify(body) }),
        );
      },
      async put<T>(path: string, body: unknown): Promise<T> {
        return parse<T>(
          await raw(path, { method: "PUT", body: JSON.stringify(body) }),
        );
      },
      async del<T>(path: string): Promise<T> {
        return parse<T>(await raw(path, { method: "DELETE" }));
      },
      async sendForm<T>(
        method: "POST" | "PUT",
        path: string,
        form: FormData,
      ): Promise<T> {
        const h: Record<string, string> = {};
        if (token) h.Authorization = `Bearer ${token}`;
        const tenantId = getActiveTenantId();
        if (tenantId) h["X-Tenant-Id"] = tenantId;
        const r = await fetch(resolveApiUrl(path), {
          method,
          body: form,
          headers: h,
        });
        return parse<T>(r);
      },
      raw,
    };
  }, [token]);
}
