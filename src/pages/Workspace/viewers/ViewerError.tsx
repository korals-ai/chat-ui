import { AlertTriangle, FileX, Lock, ServerCrash } from "lucide-react";
import { useEffect, useState } from "react";

import { useAuthActions } from "@/auth/authActions";
import NoAccessPanel from "@/components/NoAccessPanel";
import { t } from "@/i18n";
import { api } from "@/lib/api";

function httpStatus(message: string): number | null {
  const match = /^HTTP (\d{3})$/.exec(message);
  return match ? Number(match[1]) : null;
}

interface ErrorCopy {
  Icon: typeof AlertTriangle;
  title: string;
  hint: string;
}

function copyForStatus(status: number | null, action: ViewerAction): ErrorCopy {
  if (status === 403 && action === "save")
    return {
      Icon: Lock,
      title: t("viewersErrorSaveDeniedTitle"),
      hint: t("viewersErrorSaveDeniedHint"),
    };
  if (status === 403)
    return {
      Icon: Lock,
      title: t("viewersErrorNoAccessTitle"),
      hint: t("viewersErrorNoAccessHint"),
    };
  if (status === 404)
    return {
      Icon: FileX,
      title: t("viewersErrorNotFoundTitle"),
      hint: t("viewersErrorNotFoundHint"),
    };
  if (status !== null && status >= 500)
    return {
      Icon: ServerCrash,
      title: t("viewersErrorServerTitle"),
      hint: t("viewersErrorServerHint"),
    };
  return {
    Icon: AlertTriangle,
    title: t("viewersErrorGenericTitle"),
    hint: t("viewersErrorGenericHint"),
  };
}

function Panel({
  Icon,
  title,
  hint,
  code,
}: {
  Icon: typeof AlertTriangle;
  title: string;
  hint: string;
  code?: string;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-[var(--color-text-dim)]">
      <Icon className="h-10 w-10 opacity-40" />
      <p className="text-sm font-medium text-[var(--color-text)]">{title}</p>
      <p className="max-w-xs text-xs">{hint}</p>
      {code && (
        <code className="rounded bg-[var(--color-surface-2)] px-2 py-0.5 font-mono text-caption text-[var(--color-text-muted)]">
          {code}
        </code>
      )}
    </div>
  );
}

function FileNotFoundOrDenied({ path }: { path: string }) {
  const [phase, setPhase] = useState<"loading" | "denied" | "missing">(
    "loading",
  );
  const [sharers, setSharers] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    api
      .getFileSharers(path)
      .then((r) => {
        if (cancelled) return;
        setSharers(r.sharers);
        setPhase("denied");
      })
      .catch(() => {
        if (!cancelled) setPhase("missing");
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  if (phase === "loading") {
    return (
      <Panel
        Icon={FileX}
        title={t("viewersErrorOpening")}
        hint={t("viewersErrorCheckingAccess")}
      />
    );
  }
  if (phase === "missing") {
    return (
      <Panel
        Icon={FileX}
        title={t("viewersErrorNotFoundTitle")}
        hint={t("viewersErrorNotFoundHint")}
        code="HTTP 404"
      />
    );
  }
  return (
    <div className="flex h-full flex-col items-center justify-center">
      <NoAccessPanel kind="file" sharerIds={sharers} />
    </div>
  );
}

export type ViewerAction = "open" | "save";

export default function ViewerError({
  message,
  path,
  action = "open",
}: {
  message: string;
  path?: string;
  action?: ViewerAction;
}) {
  const { signIn } = useAuthActions();

  if (message === "HTTP 401") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-[var(--color-text-dim)]">
        <Lock className="h-10 w-10 opacity-40" />
        <p className="text-sm font-medium text-[var(--color-text)]">
          {t("viewersErrorNotSignedInTitle")}
        </p>
        <p className="max-w-xs text-xs">{t("viewersErrorSignInHint")}</p>
        <button
          className="rounded-md border border-[var(--color-border)] px-3 py-1 text-xs text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface-2)]"
          onClick={() => signIn()}
        >
          {t("viewersSignIn")}
        </button>
      </div>
    );
  }

  if (httpStatus(message) === 404 && path) {
    return <FileNotFoundOrDenied path={path} />;
  }

  const { Icon, title, hint } = copyForStatus(httpStatus(message), action);
  return <Panel Icon={Icon} title={title} hint={hint} code={message} />;
}
