import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import {
  APP_FRAME_ALLOW,
  APP_FRAME_SANDBOX,
  appHref,
  isNeedsPass,
  onNeedsPass,
  type ViewedApp,
} from "@/lib/appEmbed";
import { callbackFitsHost, passCallbackHref, useEmbedTicket } from "@/lib/apps";
import { cn } from "@/lib/utils";

// A tenant app's own host in a sandboxed frame, at the path it was opened
// with, public or private. A browser that holds the frame's partitioned pass
// (or its renew session) just loads the app; one without lands on the web
// app's /app-pass, which asks for a pass, and only then is an embed ticket
// minted. When the frame asks again right after (the browser kept no
// partitioned cookie), the app opens in a new tab instead: the caller holds
// that (noFramePass), so a frame it mounts again opens in a new tab too and
// mints nothing. A change of reloadSignal loads the app's address again and
// tries the frame once more. "Loading…" shows under the frame until its page
// has loaded. Callers draw the header that names the host.
export function AppFrame({
  app,
  reloadSignal,
  noFramePass,
  setNoFramePass,
  frameTestId,
  frameClassName,
}: {
  app: ViewedApp;
  reloadSignal: number;
  noFramePass: boolean;
  setNoFramePass: (noPass: boolean) => void;
  frameTestId: string;
  frameClassName?: string;
}) {
  const ticket = useEmbedTicket();
  const frame = useRef<HTMLIFrameElement>(null);
  const minting = useRef(false);
  const mintedAt = useRef<number | null>(null);
  const href = appHref(app);
  const [src, setSrc] = useState(href);
  const [load, setLoad] = useState(0);
  const [loaded, setLoaded] = useState<number | null>(null);
  const [badCallback, setBadCallback] = useState(false);

  const requestTicket = () => {
    if (minting.current) return;
    minting.current = true;
    setBadCallback(false);
    ticket
      .mutateAsync(app.host)
      .then(({ callback_url }) => {
        if (!callbackFitsHost(callback_url, app.host)) {
          setBadCallback(true);
          return;
        }
        mintedAt.current = Date.now();
        setSrc(passCallbackHref(callback_url, app.path));
        setLoad((n) => n + 1);
      })
      .catch(() => {})
      .finally(() => {
        minting.current = false;
      });
  };
  const mint = useEffectEvent(requestTicket);
  const keptNoPass = useEffectEvent(() => setNoFramePass(true));

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (
        !isNeedsPass(
          event,
          frame.current?.contentWindow,
          window.location.origin,
        )
      )
        return;
      if (onNeedsPass(mintedAt.current, Date.now()) === "fallback")
        keptNoPass();
      else mint();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const reload = useEffectEvent(() => {
    mintedAt.current = null;
    setNoFramePass(false);
    setSrc(href);
    setLoad((n) => n + 1);
  });
  const firstSignal = useRef(reloadSignal);
  useEffect(() => {
    if (reloadSignal !== firstSignal.current) reload();
  }, [reloadSignal]);

  if (noFramePass)
    return (
      <AppNotice title={t("appsViewerFallbackTitle")}>
        <p>{t("appsViewerFallbackHint")}</p>
        <Button asChild size="sm" className="mt-3 pointer-coarse:h-[44px]">
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="app-viewer-new-tab"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            {t("appsViewerNewTab")}
          </a>
        </Button>
      </AppNotice>
    );
  if (ticket.error?.status === 404)
    return (
      <AppNotice title={t("appsPassNoAccess")}>
        <p>{t("appsPassNoAccessHint")}</p>
      </AppNotice>
    );
  if (ticket.isError || badCallback)
    return (
      <AppNotice title={t("appsPassFailed")}>
        {ticket.error?.detail && <p>{ticket.error.detail}</p>}
        <Button
          variant="outline"
          size="sm"
          className="mt-3 pointer-coarse:h-[44px]"
          onClick={requestTicket}
        >
          {t("retry")}
        </Button>
      </AppNotice>
    );
  return (
    <>
      {loaded !== load && (
        <p
          dir="auto"
          role="status"
          data-testid="app-frame-loading"
          className="absolute inset-0 flex items-center justify-center text-[13px] text-[var(--color-text-dim)]"
        >
          {t("loading")}
        </p>
      )}
      <iframe
        key={load}
        ref={frame}
        src={src}
        title={t("appsViewerFrameTitle", { slug: app.slug })}
        sandbox={APP_FRAME_SANDBOX}
        allow={APP_FRAME_ALLOW}
        referrerPolicy="no-referrer"
        data-testid={frameTestId}
        onLoad={() => setLoaded(load)}
        className={cn(
          "absolute inset-0 h-full w-full border-0",
          frameClassName,
        )}
      />
    </>
  );
}

function AppNotice({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full items-center justify-center p-4">
      <div
        role="alert"
        className="flex w-full max-w-sm flex-col items-start gap-1 text-[13px] text-[var(--color-text-dim)]"
      >
        <h2 className="text-[15px] font-medium text-[var(--color-text)]">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}
