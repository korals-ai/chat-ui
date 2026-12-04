// A provider's document fonts. Staff only: every
// font is parsed by the office converter every tenant shares, so staff take
// one from its publisher, never a file a provider sent.
import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ApiError } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

import type { ProviderFont } from "./staffApi";
import { ErrorText, StaffSection } from "./staffUi";
import { useStaffClient } from "./useStaffClient";

export function StaffProviderFonts({ slug }: { slug: string }) {
  const client = useStaffClient();
  const qc = useQueryClient();
  const key = ["staff", "fonts", slug] as const;
  const input = useRef<HTMLInputElement>(null);
  const fonts = useQuery<ProviderFont[], ApiError>({
    queryKey: key,
    queryFn: () => client.fonts(slug),
    retry: false,
  });
  const refresh = () => void qc.invalidateQueries({ queryKey: key });
  const upload = useMutation<ProviderFont, ApiError, File>({
    mutationFn: (file) => client.uploadFont(slug, file),
    onSuccess: () => {
      if (input.current) input.current.value = "";
      refresh();
    },
  });
  const remove = useMutation<void, ApiError, string>({
    mutationFn: (id) => client.deleteFont(slug, id),
    onSuccess: refresh,
  });
  const busy = upload.isPending || remove.isPending;

  return (
    <StaffSection title={t("staffFontsTitle")} intro={t("staffFontsIntro")}>
      <ErrorText error={fonts.error} />
      {fonts.data && fonts.data.length === 0 && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("staffFontsNone")}
        </p>
      )}
      {fonts.data && fonts.data.length > 0 && (
        <ul className="mt-3 divide-y divide-[var(--color-border)] text-xs">
          {fonts.data.map((f) => (
            <li
              key={f.id}
              className="flex items-center justify-between gap-3 py-1.5"
            >
              <span className="min-w-0 truncate" dir="ltr">
                {f.family} {f.style}{" "}
                <span className="text-[var(--color-text-muted)]">
                  {f.file_name}
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => remove.mutate(f.id)}
              >
                {t("staffDelete")}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-3 flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const file = input.current?.files?.[0];
          if (file) upload.mutate(file);
        }}
      >
        <input
          ref={input}
          type="file"
          accept=".ttf,.otf"
          aria-label={t("staffFontsFile")}
          className="text-xs"
        />
        <Button type="submit" size="sm" disabled={busy}>
          {upload.isPending ? t("staffSaving") : t("staffFontsUpload")}
        </Button>
      </form>
      <ErrorText error={upload.error ?? remove.error} />
    </StaffSection>
  );
}
