import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import type { ApiError } from "@/api/client";
import { t } from "@/i18n";

import type { Provider } from "./staffApi";
import { ErrorText, StaffSection } from "./staffUi";
import { providersKey, useStaffClient } from "./useStaffClient";

export function StaffProvidersPage() {
  const client = useStaffClient();
  const providers = useQuery<Provider[], ApiError>({
    queryKey: providersKey,
    queryFn: () => client.listProviders(),
    retry: false,
  });

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-medium">{t("staffProvidersTitle")}</h1>
        <Link
          to="/providers/new"
          className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium"
        >
          {t("staffProvidersNew")}
        </Link>
      </div>
      <StaffSection title={t("staffProvidersListTitle")}>
        {providers.isLoading && (
          <p className="mt-3 text-xs text-[var(--color-text-muted)]">
            {t("loading")}
          </p>
        )}
        <ErrorText error={providers.error} />
        {providers.data && providers.data.length === 0 && (
          <p className="mt-3 text-xs text-[var(--color-text-muted)]">
            {t("staffProvidersNone")}
          </p>
        )}
        {providers.data && providers.data.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="text-[var(--color-text-muted)]">
                <tr>
                  <th className="py-1.5 pe-3 text-start font-medium">
                    {t("staffProvidersSlug")}
                  </th>
                  <th className="py-1.5 pe-3 text-start font-medium">
                    {t("staffProvidersName")}
                  </th>
                  <th className="py-1.5 pe-3 text-start font-medium">
                    {t("staffProvidersStatus")}
                  </th>
                  <th className="py-1.5 text-start font-medium">
                    {t("staffProvidersFiles")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {providers.data.map((p) => (
                  <tr key={p.id} data-testid={`staff-provider-${p.slug}`}>
                    <td className="py-1.5 pe-3">
                      <Link
                        to={`/providers/${encodeURIComponent(p.slug)}`}
                        className="font-mono underline-offset-2 hover:underline"
                        dir="ltr"
                      >
                        {p.slug}
                      </Link>
                    </td>
                    <td className="py-1.5 pe-3" dir="auto">
                      {p.display_name}
                    </td>
                    <td className="py-1.5 pe-3">{p.status}</td>
                    <td className="py-1.5 tabular-nums">{p.file_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </StaffSection>
    </>
  );
}
