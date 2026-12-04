import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { ArrowRight, Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { useAuthActions } from "@/auth/authActions";
import { useTheme } from "@/lib/theme";
import { product, runtimeConfig } from "@/lib/runtimeConfig";
import { t, withNodes } from "@/i18n";

// Another origin only: a same-origin target could point back here and loop.
function externalAboutUrl(): string | null {
  const url = runtimeConfig()?.theme?.aboutUrl;
  if (!url) return null;
  const { origin } = window.location;
  return new URL(url, origin).origin === origin ? null : url;
}

export default function About() {
  const aboutUrl = externalAboutUrl();
  const auth = useAuth();
  const navigate = useNavigate();
  const { signUp } = useAuthActions();
  const openSignup = () => {
    if (auth.isAuthenticated) navigate("/");
    else signUp();
  };

  useEffect(() => {
    const prev = document.title;
    const p = product();
    document.title = p.tagline ? `${p.name} — ${p.tagline}` : p.name;
    return () => {
      document.title = prev;
    };
  }, []);

  useEffect(() => {
    if (aboutUrl) window.location.replace(aboutUrl);
  }, [aboutUrl]);

  // The link stays for a shell that opens another origin outside this page
  // (the phone apps), where the replace above leaves this view in place.
  if (aboutUrl) {
    return (
      <a dir="auto" href={aboutUrl} className="block p-8 text-sm">
        {product().name}
      </a>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-text)]">
      <SiteHeader onGetStarted={openSignup} />
      <main>
        <Hero onGetStarted={openSignup} />
      </main>
      <SiteFooter />
    </div>
  );
}

function SiteHeader({ onGetStarted }: { onGetStarted: () => void }) {
  const auth = useAuth();
  const { theme, toggle } = useTheme();
  const p = product();

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--color-border)] bg-[var(--color-background)]">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2"
          aria-label={t("accountAboutHomeLabel", { name: p.name })}
        >
          {p.logoUrl && <img src={p.logoUrl} alt="" className="h-7 w-7" />}
          <span dir="auto" className="text-[18px] font-bold">
            {p.name}
          </span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={
              theme === "dark"
                ? t("accountAboutSwitchToLight")
                : t("accountAboutSwitchToDark")
            }
            className="rounded-md p-2 text-[var(--color-text-dim)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/">{t("accountSignIn")}</Link>
          </Button>
          <Button size="sm" onClick={onGetStarted}>
            {auth.isAuthenticated
              ? t("accountAboutOpenApp")
              : t("accountAboutGetStarted")}
          </Button>
        </div>
      </div>
    </header>
  );
}

function Hero({ onGetStarted }: { onGetStarted: () => void }) {
  const p = product();
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-40 h-[560px] opacity-[0.10] blur-3xl"
        style={{
          background:
            "radial-gradient(50% 60% at 30% 0%, #8b5cf6 0%, #0ea5e9 55%, transparent 100%)",
        }}
      />
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 sm:py-28">
        {p.logoUrl && (
          <img src={p.logoUrl} alt="" className="mx-auto mb-8 h-14 w-14" />
        )}
        <h1
          dir="auto"
          className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl"
        >
          {p.name}
        </h1>
        {p.tagline && (
          <p
            dir="auto"
            className="mt-5 text-xl text-[var(--color-text-dim)] sm:text-2xl"
          >
            {p.tagline}
          </p>
        )}
        {p.serviceDescription && (
          <p className="mx-auto mt-5 max-w-xl text-base text-[var(--color-text-dim)]">
            {}
            {withNodes(t("accountAboutServiceLine"), {
              name: <bdi>{p.name}</bdi>,
              description: <bdi>{p.serviceDescription}</bdi>,
            })}
          </p>
        )}
        <div className="mt-9 flex justify-center">
          <Button size="lg" onClick={onGetStarted}>
            {t("accountAboutGetStarted")}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  const p = product();
  return (
    <footer className="border-t border-[var(--color-border)]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-[var(--color-text-dim)] sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          {p.logoUrl && <img src={p.logoUrl} alt="" className="h-5 w-5" />}
          <span dir="auto" className="font-medium text-[var(--color-text)]">
            {p.name}
          </span>
        </div>
        <nav className="flex items-center gap-5">
          {p.supportEmail && (
            <a
              href={`mailto:${p.supportEmail}`}
              className="hover:text-[var(--color-text)]"
            >
              {t("accountAboutContact")}
            </a>
          )}
          <Link to="/terms" className="hover:text-[var(--color-text)]">
            {t("accountAboutTerms")}
          </Link>
          <Link to="/privacy" className="hover:text-[var(--color-text)]">
            {t("accountAboutPrivacy")}
          </Link>
          <Link to="/" className="hover:text-[var(--color-text)]">
            {t("accountSignIn")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
