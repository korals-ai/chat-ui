import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "react-oidc-context";

import { rememberPostLoginRedirect } from "@/auth/postLoginRedirect";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import { callbackFitsHost, passCallbackHref, usePassTicket } from "@/lib/apps";
import { withBase } from "@/lib/basePath";

const SIGN_IN_MARK_KEY = "appPassSignIn";
const SIGN_IN_MARK_TTL_MS = 60_000;

function signedInMoments(): boolean {
  const at = Number(sessionStorage.getItem(SIGN_IN_MARK_KEY));
  return Number.isFinite(at) && at > 0 && Date.now() - at < SIGN_IN_MARK_TTL_MS;
}

// The hop a private app sends a signed-out browser to: sign in here, get a
// one-time ticket for the app's host, and hand it to the app's callback.
export default function AppPass() {
  const [params] = useSearchParams();
  const { pathname, search } = useLocation();
  const host = params.get("host");
  const ret = params.get("return");
  const auth = useAuth();
  const ticket = usePassTicket();
  const asked = useRef(false);
  const settling = auth.isLoading || auth.activeNavigator !== undefined;

  const [signInLooped, setSignInLooped] = useState(false);
  const signIn = () => {
    if (signedInMoments()) {
      setSignInLooped(true);
      return;
    }
    sessionStorage.setItem(SIGN_IN_MARK_KEY, String(Date.now()));
    rememberPostLoginRedirect(`${pathname}${search}`);
    void auth.signinRedirect();
  };
  const requestTicket = (appHost: string) =>
    ticket.mutate(appHost, {
      onSuccess: ({ callback_url }) => {
        sessionStorage.removeItem(SIGN_IN_MARK_KEY);
        if (callbackFitsHost(callback_url, appHost))
          window.location.assign(passCallbackHref(callback_url, ret ?? "/"));
      },
      onError: (e) => {
        if (e.status === 401) signIn();
      },
    });
  const start = useEffectEvent((appHost: string) => {
    if (auth.isAuthenticated) requestTicket(appHost);
    else {
      sessionStorage.removeItem(SIGN_IN_MARK_KEY);
      signIn();
    }
  });

  useEffect(() => {
    if (host === null || settling || asked.current) return;
    asked.current = true;
    start(host);
  }, [host, settling]);

  if (host === null) return <Notice title={t("appsPassBadLink")} home />;
  if (signInLooped)
    return (
      <Notice title={t("appsPassFailed")} home>
        {t("appsPassSignInLoop")}
      </Notice>
    );
  if (ticket.error?.status === 404)
    return (
      <Notice title={t("appsPassNoAccess")} home>
        {t("appsPassNoAccessHint")}
      </Notice>
    );
  if (
    (ticket.isError && ticket.error.status !== 401) ||
    (ticket.isSuccess && !callbackFitsHost(ticket.data.callback_url, host))
  )
    return (
      <Notice title={t("appsPassFailed")} home>
        {ticket.error?.detail}
        <Button
          variant="outline"
          size="sm"
          className="mt-3 pointer-coarse:h-[44px]"
          onClick={() => requestTicket(host)}
        >
          {t("retry")}
        </Button>
      </Notice>
    );
  return (
    <p
      role="status"
      className="p-8 text-center text-[13px] text-[var(--color-text-dim)]"
    >
      {auth.isAuthenticated ? t("appsPassOpening") : t("appsPassSigningIn")}
    </p>
  );
}

function Notice({
  title,
  home,
  children,
}: {
  title: string;
  home: boolean;
  children?: ReactNode;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[var(--color-background)] p-4 text-[var(--color-text)]">
      <div className="flex w-full max-w-sm flex-col items-start gap-2">
        <h1 className="text-[15px] font-medium">{title}</h1>
        {children && (
          <div className="flex flex-col items-start text-[13px] text-[var(--color-text-dim)]">
            {children}
          </div>
        )}
        {home && (
          <a
            href={withBase("/")}
            className="mt-2 inline-flex min-h-9 items-center text-[13px] text-[var(--color-accent)] hover:underline pointer-coarse:min-h-[44px]"
          >
            {t("appsPassHome")}
          </a>
        )}
      </div>
    </main>
  );
}
