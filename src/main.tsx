/* eslint-disable react-refresh/only-export-components -- Vite entry module: it
   owns the createRoot(...).render() mount, which is inherently not a Fast
   Refresh boundary; Boot lives here with the bootstrap by design. */
import { lazy, StrictMode, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { TouchBackend } from "react-dnd-touch-backend";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider, type AuthProviderProps } from "react-oidc-context";
import { WebStorageStateStore } from "oidc-client-ts";

import { TooltipProvider } from "@/components/ui/Tooltip";

import "./index.css";
import "./bidi.css";
import App from "./App";
import FramedAppPass from "./pages/FramedAppPass";
import { AutoRenew } from "@/auth/AutoRenew";
import { signInScope, uiLocales } from "@/auth/oidcScope";
import { addBaseSlash, appUrl, withBase } from "@/lib/basePath";
import { takeAskParam } from "@/pages/Workspace/askParam";
import { AppUpdateNotice } from "@/components/AppUpdateNotice";
import { Toaster } from "@/components/ui/Toaster";
import {
  fetchPlatformConfig,
  fetchPublicConfig,
  type SignInConfig,
} from "@/auth/config";
import { retryDelayWhileWarming, retryWhileWarming } from "@/lib/api";
import { isFramedAppPass, tellParentNeedsPass } from "@/lib/appEmbed";
import { registerAppShell } from "@/lib/appShell";
import { applyBrandChrome } from "@/lib/brandChrome";
import { applyBrandDocument } from "@/lib/brandTheme";
import { setPaletteOverrides } from "@/lib/colorThemes";
import { reapplyTheme } from "@/lib/theme";
import { t } from "@/i18n";
import {
  applyBrandOverride,
  applyProviderSite,
  isStaffSite,
  loadRuntimeConfig,
  product,
  runtimeConfig,
  RuntimeConfigError,
} from "@/lib/runtimeConfig";

// The install's staff site: its own pages, loaded only there.
const StaffApp = lazy(() => import("@/staff/StaffApp"));

const QueryDevtools =
  import.meta.env.MODE === "development"
    ? lazy(() =>
        import("@tanstack/react-query-devtools").then((m) => ({
          default: m.ReactQueryDevtools,
        })),
      )
    : null;

const touchPointer =
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(pointer: coarse)").matches;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30_000,
      retry: retryWhileWarming,
      retryDelay: retryDelayWhileWarming,
    },
  },
});

function oidcConfig(cfg: SignInConfig): AuthProviderProps {
  return {
    authority: cfg.oidc_issuer,
    client_id: cfg.oidc_client_id,
    redirect_uri: appUrl("/auth/callback"),
    post_logout_redirect_uri: appUrl("/"),
    scope: signInScope(cfg),
    ui_locales: uiLocales(),
    response_type: "code",
    userStore: new WebStorageStateStore({ store: window.localStorage }),
    automaticSilentRenew: true,
    includeIdTokenInSilentRenew: true,
    silentRequestTimeoutInSeconds: 10,
    onSigninCallback: () => {
      window.history.replaceState({}, document.title, window.location.pathname);
    },
  };
}

function Boot() {
  const [cfg, setCfg] = useState<SignInConfig | null>(null);
  const [staff, setStaff] = useState(false);
  const [err, setErr] = useState<Error | null>(null);

  useEffect(() => {
    loadRuntimeConfig()
      .then(() => {
        if (isStaffSite()) {
          setStaff(true);
          return fetchPlatformConfig();
        }
        return fetchPublicConfig().then((pc) => {
          // The provider and its theme come from the address the page was
          // opened on; its theme, when it has one, replaces the install's.
          applyProviderSite(pc.provider_slug, pc.theme);
          applyBrandOverride(pc.brand, pc.product_name);
          return pc;
        });
      })
      .then((sc) => {
        const theme = runtimeConfig()?.theme;
        if (theme) {
          setPaletteOverrides(theme.light, theme.dark);
          reapplyTheme();
          applyBrandDocument(theme);
        }
        applyBrandChrome(product());
        setCfg(sc);
      })
      .catch(setErr);
  }, []);

  if (err) {
    return (
      <div className="p-8 text-sm">
        <div className="font-medium">
          {err instanceof RuntimeConfigError
            ? t("accountBootConfigInvalid")
            : t("accountBootApiUnreachable")}
        </div>
        <div className="mt-1 text-neutral-500">{err.message}</div>
      </div>
    );
  }
  if (!cfg) {
    return <div className="p-8 text-sm text-neutral-500">{t("loading")}</div>;
  }

  return (
    <AuthProvider {...oidcConfig(cfg)}>
      <AutoRenew />
      <AppUpdateNotice />
      <Toaster />
      <QueryClientProvider client={queryClient}>
        {/* Dev only. Bottom-left sat on the Files panel; bottom-right holds
            assistant-ui's DevToolsModal launcher (fixed end-5 bottom-5,
            size-9), so this button sits just before it. */}
        {QueryDevtools && (
          <Suspense fallback={null}>
            <div className="fixed end-16 bottom-5 z-[2147483646]">
              <QueryDevtools buttonPosition="relative" />
            </div>
          </Suspense>
        )}
        {}
        <DndProvider
          backend={touchPointer ? TouchBackend : HTML5Backend}
          options={touchPointer ? { delayTouchStart: 200 } : undefined}
        >
          {}
          <TooltipProvider delayDuration={0} skipDelayDuration={0}>
            <BrowserRouter basename={withBase("/")}>
              {staff ? (
                <Suspense
                  fallback={
                    <div className="p-8 text-sm text-neutral-500">
                      {t("loading")}
                    </div>
                  }
                >
                  <StaffApp />
                </Suspense>
              ) : (
                <App />
              )}
            </BrowserRouter>
          </TooltipProvider>
        </DndProvider>
      </QueryClientProvider>
    </AuthProvider>
  );
}

addBaseSlash();
const root = createRoot(document.getElementById("root")!);
if (isFramedAppPass(window)) {
  tellParentNeedsPass(window);
  root.render(<FramedAppPass />);
} else {
  takeAskParam();
  root.render(
    <StrictMode>
      <Boot />
    </StrictMode>,
  );
  if (import.meta.env.PROD) {
    window.addEventListener("load", () => registerAppShell(), { once: true });
  }
}
