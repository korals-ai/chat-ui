import type { ReactNode } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { ArrowLeft, Building2, Users } from "lucide-react";

import { framedByAnotherSite } from "@/auth/signInTab";
import { useMe } from "@/auth/useMe";
import { t, uiDir, withNodes, type MessageKey } from "@/i18n";
import { cn } from "@/lib/utils";
import { TeamAddressesPanel } from "@/pages/Settings/addresses/AddressesPanels";
import CompanyProfileCard from "@/pages/Settings/CompanyProfileCard";
import PendingInvitesPanel from "@/pages/Settings/PendingInvitesPanel";
import ProviderAdminPanel from "@/pages/Settings/ProviderAdminPanel";
import TeamPanel from "@/pages/Settings/TeamPanel";
import WorkspaceRestartCard from "@/pages/Settings/WorkspaceRestartCard";
import type { Company } from "@/auth/types";

type SectionId = "team" | "provider";

interface NavEntry {
  id: SectionId;
  labelKey: MessageKey;
  icon: ReactNode;
  visibleWhen?: "providerAdmin";
}

const NAV_ENTRIES: NavEntry[] = [
  { id: "team", labelKey: "team", icon: <Users className="h-4 w-4" /> },
  {
    id: "provider",
    labelKey: "settingsNavProvider",
    icon: <Building2 className="h-4 w-4" />,
    visibleWhen: "providerAdmin",
  },
];

function Section({
  icon,
  title,
  scope,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  scope: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="flex items-center gap-2">
        <span className="text-[var(--color-text-muted)]">{icon}</span>
        <h2 className="font-display text-sm font-medium">{title}</h2>
        <span className="rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-caption font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
          {scope}
        </span>
      </div>
      <p className="mt-1 text-xs text-[var(--color-text-muted)]">
        {description}
      </p>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

function NavButton({
  entry,
  active,
  onClick,
}: {
  entry: NavEntry;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={cn(
        "flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-start text-sm font-medium transition-colors md:w-full",
        active
          ? "bg-[var(--color-accent)]/10 text-[var(--color-accent)]"
          : "text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]",
      )}
    >
      <span className={active ? "" : "text-[var(--color-text-dim)]"}>
        {entry.icon}
      </span>
      {t(entry.labelKey)}
    </button>
  );
}

function TeamSection({
  company,
  isAdmin,
  userId,
}: {
  company: Company;
  isAdmin: boolean;
  userId: string;
}) {
  return (
    <Section
      icon={<Users className="h-4 w-4" />}
      title={t("team")}
      scope={t("settingsTeamScope")}
      description={
        isAdmin
          ? t("settingsTeamDescriptionAdmin")
          : t("settingsTeamDescription")
      }
    >
      <CompanyProfileCard company={company} isAdmin={isAdmin} />
      <TeamPanel currentUserId={userId} isAdmin={isAdmin} />
      <WorkspaceRestartCard isAdmin={isAdmin} />

      {isAdmin && (
        <div className="pt-1">
          <h3 className="text-xs font-medium text-[var(--color-text-muted)]">
            {t("settingsPendingInvitesTitle")}
          </h3>
          <div className="mt-2">
            <PendingInvitesPanel companyId={company.id} />
          </div>
          <TeamAddressesPanel tenantId={company.id} />
        </div>
      )}
    </Section>
  );
}

export default function SettingsPage() {
  const auth = useAuth();
  const me = useMe();
  const [params, setParams] = useSearchParams();

  if (auth.isLoading) return null;
  if (!auth.isAuthenticated) return <Navigate to="/" replace />;
  if (me.isLoading) return null;

  const company = me.data?.company ?? null;
  const isAdmin = me.data?.role === "admin";
  const isProviderAdmin = me.data?.is_provider_admin ?? false;

  const visible = NAV_ENTRIES.filter((e) => {
    if (e.visibleWhen === "providerAdmin") return isProviderAdmin;
    return company !== null;
  });
  const requested = params.get("section") as SectionId | null;
  const selected = visible.some((e) => e.id === requested)
    ? (requested as SectionId)
    : (visible[0]?.id ?? null);

  const select = (id: SectionId) => {
    const next = new URLSearchParams(params);
    next.set("section", id);
    setParams(next, { replace: false });
  };

  return (
    <div dir={uiDir()} className="mx-auto max-w-4xl px-4 py-8">
      {!framedByAnotherSite() && (
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
        >
          <ArrowLeft className="ui-flip-rtl h-3.5 w-3.5" />
          {t("settingsBackToApp")}
        </Link>
      )}

      <h1 className="font-display mt-4 text-xl font-medium">
        {t("settingsTitle")}
      </h1>
      <p className="mt-1 text-xs text-[var(--color-text-muted)]">
        {company?.name
          ? withNodes(
              t("settingsSignedInAsCompany", { email: me.data?.email ?? "" }),
              { company: <bdi>{company.name}</bdi> },
            )
          : t("settingsSignedInAs", { email: me.data?.email ?? "" })}
      </p>

      {!me.data || visible.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--color-text-muted)]">
          {t("settingsNoCompany")}
        </p>
      ) : (
        <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-start">
          <nav
            aria-label={t("settingsSectionsNav")}
            className="flex gap-1 overflow-x-auto border-b border-[var(--color-border)] pb-2 md:w-56 md:shrink-0 md:flex-col md:overflow-visible md:border-b-0 md:border-e md:border-[var(--color-border)] md:pb-0 md:pe-4"
          >
            {visible.map((entry) => (
              <NavButton
                key={entry.id}
                entry={entry}
                active={selected === entry.id}
                onClick={() => select(entry.id)}
              />
            ))}
          </nav>

          <div className="min-w-0 flex-1">
            {selected === "team" && company && (
              <TeamSection
                company={company}
                isAdmin={isAdmin}
                userId={me.data.id}
              />
            )}

            {selected === "provider" && (
              <Section
                icon={<Building2 className="h-4 w-4" />}
                title={t("settingsNavProvider")}
                scope={t("settingsProviderScope")}
                description={t("settingsProviderDescription")}
              >
                <ProviderAdminPanel />
              </Section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
