import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";

import type { ApiError } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";

import type { Provider, ProviderCreate } from "./staffApi";
import { fieldClass, splitList } from "./staffForm";
import { ErrorText, Field, StaffSection } from "./staffUi";
import { providersKey, useStaffClient } from "./useStaffClient";

/** Only Keycloak issuers today (identity's one IdP kind). */
const IDP_KIND = "keycloak";

export function StaffProviderNewPage() {
  const client = useStaffClient();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    slug: "",
    platform: "",
    name: "",
    ownerId: "",
    displayName: "",
    origins: "",
    inviteFrom: "",
    issuer: "",
  });
  const set = (k: keyof typeof form) => (v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const create = useMutation<Provider, ApiError, ProviderCreate>({
    mutationFn: (body) => client.createProvider(body),
    onSuccess: (p) => {
      void qc.invalidateQueries({ queryKey: providersKey });
      navigate(`/providers/${encodeURIComponent(p.slug)}`);
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const body: ProviderCreate = {
      slug: form.slug.trim(),
      platform: form.platform.trim(),
      name: form.name.trim(),
      owner_id: form.ownerId.trim(),
      display_name: form.displayName.trim(),
      origins: splitList(form.origins),
      sign_in_issuer: { idp_kind: IDP_KIND, issuer: form.issuer.trim() },
      invite_from_email: form.inviteFrom.trim() || null,
    };
    create.mutate(body);
  }

  return (
    <>
      <h1 className="text-lg font-medium">{t("staffProviderNewTitle")}</h1>
      <StaffSection title={t("staffProviderNewCore")}>
        <form className="mt-3 space-y-3" onSubmit={submit}>
          <Field label={t("staffProvidersSlug")}>
            <input
              className={`${fieldClass} font-mono`}
              dir="ltr"
              value={form.slug}
              onChange={(e) => set("slug")(e.target.value)}
              required
              autoFocus
            />
          </Field>
          <Field
            label={t("staffProviderPlatform")}
            hint={t("staffProviderPlatformHint")}
          >
            <input
              className={`${fieldClass} font-mono`}
              dir="ltr"
              value={form.platform}
              onChange={(e) => set("platform")(e.target.value)}
              required
            />
          </Field>
          <Field
            label={t("staffProviderMainName")}
            hint={t("staffProviderMainNameHint")}
          >
            <input
              className={`${fieldClass} font-mono`}
              dir="ltr"
              value={form.name}
              onChange={(e) => set("name")(e.target.value)}
            />
          </Field>
          <Field
            label={t("staffProviderOwnerId")}
            hint={t("staffProviderOwnerIdHint")}
          >
            <input
              className={`${fieldClass} font-mono`}
              dir="ltr"
              value={form.ownerId}
              onChange={(e) => set("ownerId")(e.target.value)}
              required
            />
          </Field>
          <Field label={t("staffProvidersName")}>
            <input
              className={fieldClass}
              dir="auto"
              value={form.displayName}
              onChange={(e) => set("displayName")(e.target.value)}
              required
            />
          </Field>
          <Field label={t("staffProviderOrigins")} hint={t("staffListHint")}>
            <textarea
              className={`${fieldClass} font-mono`}
              dir="ltr"
              value={form.origins}
              onChange={(e) => set("origins")(e.target.value)}
            />
          </Field>
          <Field
            label={t("staffProviderInviteFrom")}
            hint={t("staffProviderInviteFromHint")}
          >
            <input
              className={`${fieldClass} font-mono`}
              dir="ltr"
              type="email"
              value={form.inviteFrom}
              onChange={(e) => set("inviteFrom")(e.target.value)}
            />
          </Field>
          <Field
            label={t("staffProviderIssuer")}
            hint={t("staffProviderIssuerHint")}
          >
            <input
              className={`${fieldClass} font-mono`}
              dir="ltr"
              value={form.issuer}
              onChange={(e) => set("issuer")(e.target.value)}
              required
            />
          </Field>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? t("staffCreating") : t("staffProviderCreate")}
          </Button>
          <ErrorText error={create.error} />
        </form>
      </StaffSection>
      <p className="mt-4 text-xs">
        <Link to="/providers" className="underline-offset-2 hover:underline">
          {t("staffBackToProviders")}
        </Link>
      </p>
    </>
  );
}
