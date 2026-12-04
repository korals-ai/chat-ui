import { useState } from "react";

import type { ApiError } from "@/auth/apiClient";
import { t } from "@/i18n";
import {
  useReleaseMutation,
  type App,
  type Release,
  type ReleaseChange,
} from "@/lib/apps";

export interface AppChange {
  run: (change: ReleaseChange, onDone?: (release: Release) => void) => void;
  pending: boolean;
  error: string | null;
  notice: string | null;
}

function changeErrorMessage(change: ReleaseChange, error: ApiError): string {
  if (error.status === 409) return t("appsChanged");
  if (
    error.status === 403 &&
    change.kind === "access" &&
    change.access === "public"
  )
    return t("appsPublicRefused");
  return error.detail ?? error.message;
}

export function useAppChange(app: App): AppChange {
  const mutation = useReleaseMutation(app.slug);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const run: AppChange["run"] = (change, onDone) => {
    setError(null);
    setNotice(null);
    mutation.mutate(
      { ...change, expect_release: app.current_release },
      {
        onSuccess: (release) => {
          setNotice(
            change.kind === "delete"
              ? t("appsDeleted", { slug: app.slug })
              : t("appsNowOnRelease", { n: release.n }),
          );
          onDone?.(release);
        },
        onError: (e) => setError(changeErrorMessage(change, e)),
      },
    );
  };
  return { run, pending: mutation.isPending, error, notice };
}
