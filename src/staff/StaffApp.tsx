// The install's staff site: the same image on a host the install owns,
// signed in with the platform login client. Every page calls identity's
// /api/platform door, which checks the person's platform role on each call;
// this gate only decides what to show.
import { useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";
import { Navigate, NavLink, Route, Routes } from "react-router-dom";

import type { ApiError } from "@/api/client";
import { AccountGate } from "@/auth/AccountGate";
import { signOut } from "@/auth/signOut";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import { appUrl } from "@/lib/basePath";

import { StaffConnectorsPage } from "./StaffConnectorsPage";
import { StaffFilesPage } from "./StaffFilesPage";
import { StaffListPage } from "./StaffListPage";
import { StaffProviderNewPage } from "./StaffProviderNewPage";
import { StaffProviderPage } from "./StaffProviderPage";
import { StaffProvidersPage } from "./StaffProvidersPage";
import { StaffToolsPage } from "./StaffToolsPage";
import type { StaffMe } from "./staffApi";
import { staffMeKey, useStaffClient } from "./useStaffClient";

export default function StaffApp() {
  const auth = useAuth();
  const needsSignIn =
    !auth.isLoading && !auth.activeNavigator && !auth.error && !auth.user;

  useEffect(() => {
    if (needsSignIn) void auth.signinRedirect();
  }, [needsSignIn, auth]);

  if (auth.error) {
    // A refused renew (the realm's session ended) leaves the stored user in
    // place, so nothing above redirects: offer a fresh sign-in.
    return (
      <StaffMessage title={t("staffSignInFailed")}>
        {auth.error.message}
        <Button
          type="button"
          size="sm"
          className="mt-4 block"
          onClick={() =>
            void auth.removeUser().then(() => auth.signinRedirect())
          }
        >
          {t("staffSignInAgain")}
        </Button>
      </StaffMessage>
    );
  }
  if (!auth.isAuthenticated) {
    return <StaffMessage title={t("staffSigningIn")} />;
  }
  // The page enters its account (the person, no tenant) before any page
  // renders: shared pieces such as the connector rows read it per request.
  return (
    <AccountGate>
      <StaffGate />
    </AccountGate>
  );
}

function StaffGate() {
  const client = useStaffClient();
  const me = useQuery<StaffMe, ApiError>({
    queryKey: staffMeKey,
    queryFn: () => client.me(),
    retry: false,
  });

  if (me.isLoading) return <StaffMessage title={t("loading")} />;
  if (me.error) {
    return (
      <StaffMessage
        title={
          me.error.status === 403
            ? t("staffNotStaffTitle")
            : t("staffUnavailableTitle")
        }
        signOut
      >
        {me.error.status === 403
          ? t("staffNotStaffBody")
          : (me.error.detail ?? me.error.message)}
      </StaffMessage>
    );
  }
  if (!me.data) return null;

  return (
    <StaffShell me={me.data}>
      <Routes>
        <Route path="/" element={<Navigate to="/providers" replace />} />
        <Route path="/auth/callback" element={<Navigate to="/" replace />} />
        <Route path="/providers" element={<StaffProvidersPage />} />
        <Route path="/providers/new" element={<StaffProviderNewPage />} />
        <Route path="/providers/:slug" element={<StaffProviderPage />} />
        <Route path="/tools" element={<StaffToolsPage />} />
        <Route path="/files" element={<StaffFilesPage />} />
        <Route path="/connectors" element={<StaffConnectorsPage />} />
        <Route path="/staff" element={<StaffListPage />} />
        <Route path="*" element={<Navigate to="/providers" replace />} />
      </Routes>
    </StaffShell>
  );
}

const NAV: { to: string; label: () => string }[] = [
  { to: "/providers", label: () => t("staffNavProviders") },
  { to: "/tools", label: () => t("staffNavTools") },
  { to: "/files", label: () => t("staffNavFiles") },
  { to: "/connectors", label: () => t("staffNavConnectors") },
  { to: "/staff", label: () => t("staffNavStaff") },
];

function StaffShell({ me, children }: { me: StaffMe; children: ReactNode }) {
  const auth = useAuth();
  return (
    <div className="min-h-dvh bg-[var(--color-bg)] text-[var(--color-text)]">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <nav
            aria-label={t("staffNavLabel")}
            className="flex flex-wrap items-center gap-1"
          >
            <span className="me-3 text-sm font-medium">{t("staffTitle")}</span>
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-md px-2.5 py-1.5 text-xs ${
                    isActive
                      ? "bg-[var(--color-surface-2)] font-medium"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                  }`
                }
              >
                {item.label()}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2 text-xs">
            <span dir="ltr" className="text-[var(--color-text-muted)]">
              {me.email}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void signOut(auth, appUrl("/"))}
            >
              {t("staffSignOut")}
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}

function StaffMessage({
  title,
  children,
  signOut: withSignOut,
}: {
  title: string;
  children?: ReactNode;
  signOut?: boolean;
}) {
  const auth = useAuth();
  return (
    <div className="mx-auto mt-16 max-w-md p-8 text-sm">
      <div className="font-medium">{title}</div>
      {children && (
        <div className="mt-1 text-[var(--color-text-muted)]">{children}</div>
      )}
      {withSignOut && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => void signOut(auth, appUrl("/"))}
        >
          {t("staffSignOut")}
        </Button>
      )}
    </div>
  );
}
