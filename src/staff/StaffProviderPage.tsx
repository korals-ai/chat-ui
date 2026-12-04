import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";

import type { ApiError } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import { META_SEPARATOR } from "@/pages/ProviderConsole/consoleText";
import { InstructionFiles } from "@/pages/ProviderConsole/InstructionFiles";

import type { IssuerWrite, Provider, ProviderPatch } from "./staffApi";
import { StaffProviderCredential } from "./StaffProviderCredential";
import { StaffProviderFonts } from "./StaffProviderFonts";
import { StaffModelGrants, StaffToolGrants } from "./StaffProviderGrants";
import { fieldClass, splitList } from "./staffForm";
import { ErrorText, Field, StaffSection } from "./staffUi";
import { providersKey, useStaffClient } from "./useStaffClient";

const IDP_KIND = "keycloak";

export function StaffProviderPage() {
  const { slug = "" } = useParams();
  const client = useStaffClient();
  const providers = useQuery<Provider[], ApiError>({
    queryKey: providersKey,
    queryFn: () => client.listProviders(),
    retry: false,
  });
  const provider = providers.data?.find((p) => p.slug === slug);
  const files = useMemo(() => client.providerFiles(slug), [client, slug]);

  return (
    <>
      <p className="text-xs">
        <Link to="/providers" className="underline-offset-2 hover:underline">
          {t("staffBackToProviders")}
        </Link>
      </p>
      <h1 className="mt-2 text-lg font-medium">
        <span dir="auto">{provider?.display_name ?? slug}</span>{" "}
        <code className="text-sm text-[var(--color-text-muted)]" dir="ltr">
          {slug}
        </code>
      </h1>
      {providers.isLoading && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("loading")}
        </p>
      )}
      <ErrorText error={providers.error} />
      {providers.data && !provider && (
        <p className="mt-3 text-xs">{t("staffProviderMissing")}</p>
      )}
      {provider && (
        <>
          <CoreSection
            key={provider.id + provider.status}
            provider={provider}
          />
          <IssuersSection provider={provider} />
          <StaffModelGrants slug={slug} />
          <StaffToolGrants slug={slug} />
          <InstructionFiles files={files} disabled={false} />
          <StaffProviderFonts slug={slug} />
          <StaffProviderCredential slug={slug} />
        </>
      )}
    </>
  );
}

function useProviderWrite<V>(fn: (v: V) => Promise<Provider>) {
  const qc = useQueryClient();
  return useMutation<Provider, ApiError, V>({
    mutationFn: fn,
    onSuccess: () => void qc.invalidateQueries({ queryKey: providersKey }),
  });
}

function CoreSection({ provider }: { provider: Provider }) {
  const client = useStaffClient();
  const [form, setForm] = useState({
    displayName: provider.display_name,
    origins: provider.origins.join("\n"),
    inviteFrom: provider.invite_from_email ?? "",
    status: provider.status,
    brand: JSON.stringify(provider.brand, null, 2),
  });
  const [brandProblem, setBrandProblem] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (v: string) =>
    setForm((f) => ({ ...f, [k]: v }));
  const save = useProviderWrite<ProviderPatch>((body) =>
    client.patchProvider(provider.slug, body),
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    let brand: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(form.brand || "{}");
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        Array.isArray(parsed)
      ) {
        throw new Error("not an object");
      }
      brand = parsed as Record<string, unknown>;
    } catch {
      setBrandProblem(t("staffProviderBrandInvalid"));
      return;
    }
    setBrandProblem(null);
    save.mutate({
      display_name: form.displayName.trim(),
      origins: splitList(form.origins),
      invite_from_email: form.inviteFrom.trim() || null,
      status: form.status,
      brand,
    });
  }

  return (
    <StaffSection title={t("staffProviderCore")} testId="staff-provider-core">
      <form className="mt-3 space-y-3" onSubmit={submit}>
        <Field label={t("staffProvidersName")}>
          <input
            className={fieldClass}
            dir="auto"
            value={form.displayName}
            onChange={(e) => set("displayName")(e.target.value)}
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
        <Field label={t("staffProvidersStatus")}>
          <select
            className={fieldClass}
            value={form.status}
            onChange={(e) => set("status")(e.target.value)}
          >
            <option value="active">{t("staffProviderActive")}</option>
            <option value="disabled">{t("staffProviderDisabled")}</option>
          </select>
        </Field>
        <Field
          label={t("staffProviderBrand")}
          hint={t("staffProviderBrandHint")}
        >
          <textarea
            className={`${fieldClass} h-40 font-mono`}
            dir="ltr"
            value={form.brand}
            onChange={(e) => set("brand")(e.target.value)}
            spellCheck={false}
          />
        </Field>
        {brandProblem && (
          <p role="alert" className="text-xs text-red-600">
            {brandProblem}
          </p>
        )}
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? t("staffSaving") : t("staffSaveChanges")}
        </Button>
        {save.isSuccess && (
          <p className="text-xs text-green-700 dark:text-green-300">
            {t("staffSaved")}
          </p>
        )}
        <ErrorText error={save.error} />
      </form>
    </StaffSection>
  );
}

function IssuersSection({ provider }: { provider: Provider }) {
  const client = useStaffClient();
  const slug = provider.slug;
  const signIn = useProviderWrite<string>((id) =>
    client.patchProvider(slug, { oidc_sign_in_issuer_id: id }),
  );
  const remove = useProviderWrite<string>((id) =>
    client.removeIssuer(slug, id),
  );
  const add = useProviderWrite<IssuerWrite>((body) =>
    client.addIssuer(slug, body),
  );
  const [issuer, setIssuer] = useState("");
  const [clientId, setClientId] = useState("");
  const [cliClientId, setCliClientId] = useState("");
  const [logoutUrl, setLogoutUrl] = useState("");
  const [signupUrl, setSignupUrl] = useState("");
  const busy = signIn.isPending || remove.isPending || add.isPending;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const body: IssuerWrite = { idp_kind: IDP_KIND, issuer: issuer.trim() };
    if (clientId.trim()) {
      body.client_id = clientId.trim();
      body.cli_client_id = cliClientId.trim() || null;
      body.logout_url = logoutUrl.trim();
      body.signup_url = signupUrl.trim();
    }
    add.mutate(body, {
      onSuccess: () => {
        setIssuer("");
        setClientId("");
        setCliClientId("");
        setLogoutUrl("");
        setSignupUrl("");
      },
    });
  }

  return (
    <StaffSection
      title={t("staffIssuersTitle")}
      intro={t("staffIssuersIntro")}
      testId="staff-provider-issuers"
    >
      <ul className="mt-3 divide-y divide-[var(--color-border)]">
        {provider.issuers.map((i) => (
          <li
            key={i.id}
            className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
          >
            <div className="min-w-0" dir="ltr">
              <code className="block truncate">{i.issuer}</code>
              <span className="text-caption text-[var(--color-text-muted)]">
                {[
                  i.idp_kind,
                  i.client_id,
                  i.cli_client_id,
                  i.client_managed
                    ? t("staffIssuerManaged")
                    : t("staffIssuerBrought"),
                ]
                  .filter(Boolean)
                  .join(META_SEPARATOR)}
              </span>
            </div>
            {i.id === provider.oidc_sign_in_issuer_id ? (
              <span className="text-[var(--color-text-muted)]">
                {t("staffIssuerSignsInHere")}
              </span>
            ) : (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => signIn.mutate(i.id)}
                >
                  {t("staffIssuerUseForSignIn")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => remove.mutate(i.id)}
                >
                  {t("staffIssuerStopTrusting")}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <ErrorText error={signIn.error ?? remove.error} />
      <h3 className="mt-4 text-xs font-medium">{t("staffIssuerAddTitle")}</h3>
      <p className="mt-0.5 text-caption text-[var(--color-text-muted)]">
        {t("staffIssuerAddIntro")}
      </p>
      <form className="mt-2 space-y-2" onSubmit={submit}>
        <Field label={t("staffProviderIssuer")}>
          <input
            className={`${fieldClass} font-mono`}
            dir="ltr"
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            required
          />
        </Field>
        <Field label={t("staffIssuerClientId")} hint={t("staffOptional")}>
          <input
            className={`${fieldClass} font-mono`}
            dir="ltr"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
          />
        </Field>
        {clientId.trim() && (
          <>
            <Field
              label={t("staffIssuerCliClientId")}
              hint={t("staffOptional")}
            >
              <input
                className={`${fieldClass} font-mono`}
                dir="ltr"
                value={cliClientId}
                onChange={(e) => setCliClientId(e.target.value)}
              />
            </Field>
            <Field label={t("staffIssuerLogoutUrl")}>
              <input
                className={`${fieldClass} font-mono`}
                dir="ltr"
                value={logoutUrl}
                onChange={(e) => setLogoutUrl(e.target.value)}
                required
              />
            </Field>
            <Field label={t("staffIssuerSignupUrl")}>
              <input
                className={`${fieldClass} font-mono`}
                dir="ltr"
                value={signupUrl}
                onChange={(e) => setSignupUrl(e.target.value)}
                required
              />
            </Field>
          </>
        )}
        <Button type="submit" disabled={busy || !issuer.trim()}>
          {add.isPending ? t("staffSaving") : t("staffIssuerTrust")}
        </Button>
        <ErrorText error={add.error} />
      </form>
    </StaffSection>
  );
}
