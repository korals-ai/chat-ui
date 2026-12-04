import { useEffect, useState } from "react";

import { api } from "@/lib/api";

interface ObjectUrlState {
  url: string | null;
  error: string | null;
  oversized: boolean;
  sizeBytes: number | null;
}

const INITIAL: ObjectUrlState = {
  url: null,
  error: null,
  oversized: false,
  sizeBytes: null,
};

export function useObjectUrl(
  path: string,
  opts: { enabled?: boolean; maxBytes?: number } = {},
): ObjectUrlState {
  const { enabled = true, maxBytes } = opts;
  const [state, setState] = useState<ObjectUrlState>(INITIAL);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let created: string | null = null;

    api
      .fetchFileContent(path)
      .then(async (res) => {
        const len = res.headers?.get?.("content-length");
        const sizeBytes = len != null ? Number(len) : null;

        if (
          maxBytes != null &&
          sizeBytes != null &&
          Number.isFinite(sizeBytes) &&
          sizeBytes > maxBytes
        ) {
          if (!cancelled)
            setState({ url: null, error: null, oversized: true, sizeBytes });
          return;
        }

        const blob = await res.blob();
        if (cancelled) return;
        created = URL.createObjectURL(blob);
        setState({
          url: created,
          error: null,
          oversized: false,
          sizeBytes: sizeBytes ?? blob.size ?? null,
        });
      })
      .catch((e) => {
        if (!cancelled)
          setState({
            url: null,
            error: e instanceof Error ? e.message : String(e),
            oversized: false,
            sizeBytes: null,
          });
      });

    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [path, enabled, maxBytes]);

  return state;
}
