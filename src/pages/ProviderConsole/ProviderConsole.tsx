import { useId, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { t, withNodes } from "@/i18n";

import { InstructionFiles } from "./InstructionFiles";
import { ProviderMcpServersSection } from "./ProviderMcpServersSection";
import { ProviderScopeSection } from "./ProviderScopeSection";
import { modelsScope, toolsScope } from "./providerScopes";
import { ProviderPricingSection } from "./ProviderPricingSection";
import { ProviderPromoSection } from "./ProviderPromoSection";
import type { ApiError } from "@/api/client";
import type { ProviderBrand, ProviderClient, ProviderMe } from "./providerApi";

const meKey = ["provider-console", "me"] as const;
const brandKey = ["provider-console", "brand"] as const;
const PROVIDER_FILES_SCOPE = ["provider-console"] as const;

/** Settings → Provider: everything a signed-in provider admin sets for its
 * provider. */
export function Manager({ client }: { client: ProviderClient }) {
  const qc = useQueryClient();

  const [notice, setNotice] = useState<string | null>(null);

  const me = useQuery<ProviderMe, ApiError>({
    queryKey: meKey,
    queryFn: () => client.me(),
    retry: false,
  });

  const brand = useQuery<ProviderBrand, ApiError>({
    queryKey: brandKey,
    queryFn: () => client.getBrand(),
    retry: false,
  });

  const saveBrand = useMutation<ProviderBrand, ApiError, ProviderBrand>({
    mutationFn: (b) => client.putBrand(b),
    onSuccess: (saved) => {
      setNotice(t("consoleBrandSaved"));
      qc.setQueryData(brandKey, saved);
    },
  });

  const scopes = useMemo(
    () => ({ models: modelsScope(client), tools: toolsScope(client) }),
    [client],
  );

  const busy = saveBrand.isPending;

  return (
    <>
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-lg font-medium">{t("consoleTitle")}</h1>
          <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
            {me.isLoading && t("loading")}
            {me.data &&
              withNodes(t("consoleManaging"), {
                name: (
                  <span className="font-medium">{me.data.display_name}</span>
                ),
                slug: <code>{me.data.slug}</code>,
              })}
          </p>
        </div>
      </header>

      <section className="mt-6 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <h2 className="text-sm font-medium">{t("consoleBrandTitle")}</h2>
        <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
          {t("consoleBrandIntro")}
        </p>
        {brand.isLoading && (
          <p className="mt-3 text-xs text-[var(--color-text-muted)]">
            {t("consoleBrandLoading")}
          </p>
        )}
        {brand.isError && (
          <p className="mt-3 text-xs text-red-600">
            {brand.error.detail ?? brand.error.message}
          </p>
        )}
        {brand.data && (
          <BrandEditor
            initial={brand.data}
            saving={saveBrand.isPending}
            disabled={busy}
            onSave={(b) => {
              setNotice(null);
              saveBrand.mutate(b);
            }}
          />
        )}
      </section>

      <ProviderScopeSection scope={scopes.models} disabled={busy} />

      <ProviderScopeSection scope={scopes.tools} disabled={busy} />

      <ProviderMcpServersSection client={client} disabled={busy} />

      <ProviderPricingSection client={client} disabled={busy} />

      <ProviderPromoSection client={client} disabled={busy} />

      <InstructionFiles
        files={{ ...client, scope: PROVIDER_FILES_SCOPE }}
        disabled={busy}
      />

      {notice && (
        <div className="mt-4 rounded bg-green-50 px-3 py-2 text-xs text-green-700 dark:bg-green-950/40 dark:text-green-300">
          {notice}
        </div>
      )}
    </>
  );
}

interface BrandEditorProps {
  initial: ProviderBrand;
  saving: boolean;
  disabled: boolean;
  onSave: (brand: ProviderBrand) => void;
}

function BrandEditor({ initial, saving, disabled, onSave }: BrandEditorProps) {
  const p = initial.product ?? {};
  const c = initial.content ?? {};
  const asStr = (v: unknown): string => (typeof v === "string" ? v : "");
  const asLines = (v: unknown): string =>
    Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string").join("\n")
      : "";

  const [name, setName] = useState(asStr(p.name));
  const [tagline, setTagline] = useState(asStr(p.tagline));
  const [logoUrl, setLogoUrl] = useState(asStr(p.logoUrl));
  const [heading, setHeading] = useState(asStr(c.emptyChatHeading));
  const [subtext, setSubtext] = useState(asStr(c.emptyChatSubtext));
  const [quickStarts, setQuickStarts] = useState(
    asLines(c.emptyChatQuickStarts),
  );
  const [terms, setTerms] = useState(asStr(c.termsOfService));
  const [privacy, setPrivacy] = useState(asStr(c.privacyPolicy));
  const [logPanel, setLogPanel] = useState(initial.ui?.computer !== false);
  const [proGrid, setProGrid] = useState(initial.ui?.proGrid === true);
  const [aiToolkit, setAiToolkit] = useState(initial.ui?.aiToolkit === true);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const editableProduct = new Set(["name", "tagline", "logoUrl"]);
    const editableContent = new Set([
      "emptyChatHeading",
      "emptyChatSubtext",
      "emptyChatQuickStarts",
      "termsOfService",
      "privacyPolicy",
      // Retired (the composer placeholder is one fixed string now): a save
      // drops the key a provider stored before.
      "emptyChatSuggestions",
    ]);

    const product: Record<string, string> = {};
    for (const [k, v] of Object.entries(p)) {
      if (!editableProduct.has(k) && typeof v === "string") product[k] = v;
    }
    const put = (k: string, v: string) => {
      const trimmed = v.trim();
      if (trimmed) product[k] = trimmed;
    };
    put("name", name);
    put("tagline", tagline);
    put("logoUrl", logoUrl);

    const content: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(c)) {
      if (!editableContent.has(k)) content[k] = v;
    }
    if (heading.trim()) content.emptyChatHeading = heading.trim();
    if (subtext.trim()) content.emptyChatSubtext = subtext.trim();
    const qs = quickStarts
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (qs.length) content.emptyChatQuickStarts = qs;
    if (terms.trim()) content.termsOfService = terms.trim();
    if (privacy.trim()) content.privacyPolicy = privacy.trim();

    onSave({
      product,
      content,
      ui: { ...(initial.ui ?? {}), computer: logPanel, proGrid, aiToolkit },
    });
  }

  const fieldId = useId();
  const field =
    "mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]";

  return (
    <form className="mt-3 space-y-3" onSubmit={submit}>
      <label className="block" htmlFor={`${fieldId}-name`}>
        <span className="text-xs font-medium">
          {t("consoleBrandProductName")}
        </span>
        <Input
          id={`${fieldId}-name`}
          aria-label={t("consoleBrandProductName")}
          className="mt-1 w-full"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("consoleBrandProductNamePlaceholder")}
        />
      </label>
      <label className="block" htmlFor={`${fieldId}-tagline`}>
        <span className="text-xs font-medium">{t("consoleBrandTagline")}</span>
        <Input
          id={`${fieldId}-tagline`}
          aria-label={t("consoleBrandTagline")}
          className="mt-1 w-full"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
        />
      </label>
      <label className="block" htmlFor={`${fieldId}-logo`}>
        <span className="text-xs font-medium">{t("consoleBrandLogoUrl")}</span>
        <Input
          id={`${fieldId}-logo`}
          aria-label={t("consoleBrandLogoUrl")}
          className="mt-1 w-full font-mono"
          value={logoUrl}
          onChange={(e) => setLogoUrl(e.target.value)}
          placeholder={t("consoleBrandLogoUrlPlaceholder")}
        />
      </label>
      <label className="block" htmlFor={`${fieldId}-heading`}>
        <span className="text-xs font-medium">{t("consoleBrandHeading")}</span>
        <Input
          id={`${fieldId}-heading`}
          aria-label={t("consoleBrandHeading")}
          className="mt-1 w-full"
          value={heading}
          onChange={(e) => setHeading(e.target.value)}
        />
      </label>
      <label className="block" htmlFor={`${fieldId}-subtext`}>
        <span className="text-xs font-medium">{t("consoleBrandSubtext")}</span>
        <Input
          id={`${fieldId}-subtext`}
          aria-label={t("consoleBrandSubtext")}
          className="mt-1 w-full"
          value={subtext}
          onChange={(e) => setSubtext(e.target.value)}
        />
      </label>
      <label className="block">
        <span className="text-xs font-medium">
          {t("consoleBrandQuickStartsLabel")}
        </span>
        <textarea
          aria-label={t("consoleBrandQuickStarts")}
          className={`${field} h-24 font-mono`}
          value={quickStarts}
          onChange={(e) => setQuickStarts(e.target.value)}
          spellCheck={false}
        />
      </label>
      <label className="block">
        <span className="text-xs font-medium">{t("consoleBrandTerms")}</span>
        <textarea
          aria-label={t("consoleBrandTerms")}
          className={`${field} h-40 font-mono`}
          dir="auto"
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
          spellCheck={false}
        />
      </label>
      <label className="block">
        <span className="text-xs font-medium">{t("consoleBrandPrivacy")}</span>
        <textarea
          aria-label={t("consoleBrandPrivacy")}
          className={`${field} h-40 font-mono`}
          dir="auto"
          value={privacy}
          onChange={(e) => setPrivacy(e.target.value)}
          spellCheck={false}
        />
        <span className="mt-1 block text-xs text-[var(--color-text-dim)]">
          {t("consoleBrandLegalHelp")}
        </span>
      </label>
      <BrandSwitch
        label={t("consoleBrandLog")}
        help={t("consoleBrandLogHelp")}
        checked={logPanel}
        onChange={setLogPanel}
      />
      <BrandSwitch
        label={t("consoleBrandProGrid")}
        help={t("consoleBrandProGridHelp")}
        checked={proGrid}
        onChange={setProGrid}
      />
      <BrandSwitch
        label={t("consoleBrandAiToolkit")}
        help={t("consoleBrandAiToolkitHelp")}
        checked={aiToolkit}
        disabled={!proGrid}
        onChange={setAiToolkit}
      />
      <Button type="submit" disabled={disabled}>
        {saving ? t("consoleSaving") : t("consoleBrandSave")}
      </Button>
    </form>
  );
}

function BrandSwitch({
  label,
  help,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  help: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-2">
      <input
        type="checkbox"
        aria-label={label}
        className="mt-0.5"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="text-xs">
        <span className="font-medium">{label}</span>
        <span className="block text-[var(--color-text-dim)]">{help}</span>
      </span>
    </label>
  );
}
