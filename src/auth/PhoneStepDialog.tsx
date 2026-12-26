import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";
import { X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { useApiClient } from "@/auth/apiClient";
import {
  ensureCompany,
  pendingInvitesOf,
  phoneRefusalOf,
  type AwaitingInvite,
  type PhoneRefusal,
} from "@/auth/authActions";
import { publicConfig } from "@/auth/config";
import {
  displayMobile,
  exampleMobile,
  nationalMobile,
  smsCode,
} from "@/auth/phoneNumber";
import { signOut } from "@/auth/signOut";
import {
  sendVerificationCode,
  SmsError,
  verifyPhoneNumber,
} from "@/auth/smsVerification";
import { intlLocale, t, withNodes, type MessageKey } from "@/i18n";
import { appUrl } from "@/lib/basePath";

// One full sign-in per tab when a renewed token still carries no number (a
// session begun before the phone scope was asked for cannot gain it by a
// refresh); a second refusal shows an error instead of looping.
const REDIRECTED_KEY = "phoneStep.redirected";

interface Props {
  /** The refusal POST /api/tenants answered; null keeps the dialog shut. */
  refusal: PhoneRefusal | null;
  /** The person already chose a workspace of their own over their invites:
   * the sign-up after the phone step says so again. */
  ignorePendingInvites: boolean;
  /** The sign-up went through. */
  onSignedUp: () => void;
  /** The sign-up was refused for invites to join instead. */
  onInvited: (invites: AwaitingInvite[]) => void;
}

function smsMessage(e: unknown): MessageKey {
  if (!(e instanceof SmsError)) return "accountPhoneTryLater";
  switch (e.code) {
    case "VERIFICATION_CODE_INVALID":
      return "accountPhoneCodeInvalid";
    case "VERIFICATION_CODE_EXPIRED":
      return "accountPhoneCodeExpired";
    case "VERIFICATION_CODE_REQUIRED":
      return "accountPhoneCodeRequired";
    case "AREA_NOT_SUPPORTED":
    case "PHONE_NUMBER_REQUIRED":
      return "accountPhoneNotSupported";
    case "AUTHENTICATION_REQUIRED":
      return "accountPhoneSessionExpired";
    default:
      return "accountPhoneTryLater";
  }
}

function secondsUntil(epochMs: number | null, now: number): number {
  return epochMs == null ? 0 : Math.max(0, Math.ceil((epochMs - now) / 1000));
}

/**
 * The "add your mobile number" step of a sign-up on a phone platform: the
 * number, an SMS code, then the sign-up again with a renewed id token that
 * carries the verified number. phone_conflict and phone_changed only say
 * what to do; the number cannot be changed here.
 */
export default function PhoneStepDialog({
  refusal,
  ignorePendingInvites,
  onSignedUp,
  onInvited,
}: Props) {
  const auth = useAuth();
  const api = useApiClient();
  const [blocked, setBlocked] = useState<PhoneRefusal | null>(null);
  const [rawNumber, setRawNumber] = useState("");
  const [national, setNational] = useState<string | null>(null);
  const [rawCode, setRawCode] = useState("");
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<MessageKey | null>(null);

  const shown = blocked ?? refusal;
  const wait = secondsUntil(resendAt, now);

  useEffect(() => {
    if (wait <= 0) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [wait]);

  const issuer = () => publicConfig().oidc_issuer;
  // Read only once the dialog is open or acting, which happens only on a
  // phone platform: fetchPublicConfig refuses one without its rule. The
  // dialog is mounted on every platform, where the rule is null.
  const rule = () => publicConfig().platform.phone_rule!;
  const example = shown == null ? "" : exampleMobile(rule(), intlLocale());

  const send = async (number: string) => {
    setBusy(true);
    setErr(null);
    try {
      const sent = await sendVerificationCode(issuer(), rule(), number);
      setNational(number);
      setResendAt(sent.resendExpires);
      setNow(Date.now());
    } catch (e) {
      if (e instanceof SmsError && e.code === "RESEND_TOO_SOON") {
        // A code went out already: ask for it, and count down to the next.
        setNational(number);
        setResendAt(e.resendExpires ?? null);
        setNow(Date.now());
      } else {
        setErr(smsMessage(e));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const number = nationalMobile(rawNumber, rule());
    if (!number) {
      setErr("accountPhoneNumberInvalid");
      return;
    }
    void send(number);
  };

  const handleCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = smsCode(rawCode);
    if (!national) return;
    if (!code) {
      setErr("accountPhoneCodeRequired");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      await verifyPhoneNumber(issuer(), rule(), national, code);
    } catch (e2) {
      setErr(smsMessage(e2));
      setBusy(false);
      return;
    }
    try {
      const user = await auth.signinSilent();
      await ensureCompany(api, user?.id_token, ignorePendingInvites);
      sessionStorage.removeItem(REDIRECTED_KEY);
      onSignedUp();
    } catch (e3) {
      const invites = pendingInvitesOf(e3);
      if (invites) {
        setBusy(false);
        onInvited(invites);
        return;
      }
      const again = phoneRefusalOf(e3);
      if (again === "phone_conflict" || again === "phone_changed") {
        setBlocked(again);
      } else if (
        again === "phone_required" &&
        !sessionStorage.getItem(REDIRECTED_KEY)
      ) {
        sessionStorage.setItem(REDIRECTED_KEY, "1");
        void auth.signinRedirect();
        return;
      } else {
        setErr("accountPhoneStillRequired");
      }
    }
    setBusy(false);
  };

  const changeNumber = () => {
    setNational(null);
    setRawCode("");
    setErr(null);
  };

  const handleSignOut = () => signOut(auth, appUrl("/"));
  const seconds = new Intl.NumberFormat(intlLocale()).format(wait);

  return (
    <Dialog open={shown != null} onOpenChange={() => {}}>
      <DialogContent
        className="max-w-xs sm:max-w-md"
        hideClose
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <button
          type="button"
          onClick={handleSignOut}
          aria-label={t("accountSignOut")}
          title={t("accountSignOut")}
          className="absolute end-3 top-3 rounded-md p-1 text-[var(--color-text-dim)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
        >
          <X className="h-4 w-4" />
        </button>
        <DialogHeader>
          <DialogTitle>{t("accountPhoneTitle")}</DialogTitle>
          {shown === "phone_required" && (
            <DialogDescription>
              {t("accountPhoneDescription")}
            </DialogDescription>
          )}
        </DialogHeader>
        {shown === "phone_conflict" || shown === "phone_changed" ? (
          <div className="mt-2 space-y-3 text-sm">
            <p role="alert" dir="auto">
              {t(
                shown === "phone_conflict"
                  ? "accountPhoneConflict"
                  : "accountPhoneChanged",
              )}
            </p>
            <Button type="button" className="w-full" onClick={handleSignOut}>
              {t("accountSignOut")}
            </Button>
          </div>
        ) : national == null ? (
          <form className="mt-2 space-y-3" onSubmit={handleNumber} noValidate>
            <label className="block text-xs text-[var(--color-text)]">
              <span className="mb-1 block font-medium">
                {t("accountPhoneNumberLabel")}
              </span>
              <Input
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                dir="ltr"
                name="phone"
                value={rawNumber}
                onChange={(e) => setRawNumber(e.target.value)}
                placeholder={example}
                maxLength={24}
                className="h-[44px] sm:h-9"
                aria-invalid={err === "accountPhoneNumberInvalid"}
                autoFocus
              />
            </label>
            {err && <ErrorLine k={err} example={example} />}
            <Button
              type="submit"
              className="h-[44px] w-full sm:h-9"
              disabled={busy || rawNumber.trim() === ""}
            >
              {busy ? t("accountPhoneSending") : t("accountPhoneSendCode")}
            </Button>
          </form>
        ) : (
          <form className="mt-2 space-y-3" onSubmit={handleCode} noValidate>
            <p className="text-xs text-[var(--color-text-dim)]" dir="auto">
              {withNodes(t("accountPhoneCodeSentTo"), {
                number: (
                  <bdi dir="ltr" className="tabular-nums">
                    {displayMobile(national, rule())}
                  </bdi>
                ),
              })}
            </p>
            <label className="block text-xs text-[var(--color-text)]">
              <span className="mb-1 block font-medium">
                {t("accountPhoneCodeLabel")}
              </span>
              <Input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                dir="ltr"
                name="code"
                value={rawCode}
                onChange={(e) => setRawCode(e.target.value)}
                maxLength={8}
                className="h-[44px] text-center tracking-[0.3em] tabular-nums sm:h-9"
                aria-invalid={
                  err === "accountPhoneCodeInvalid" ||
                  err === "accountPhoneCodeRequired"
                }
                autoFocus
              />
            </label>
            {err && <ErrorLine k={err} example={example} />}
            <Button
              type="submit"
              className="h-[44px] w-full sm:h-9"
              disabled={busy || rawCode.trim() === ""}
            >
              {busy ? t("accountPhoneVerifying") : t("accountPhoneVerify")}
            </Button>
            <div className="flex items-center justify-between gap-2 text-xs">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-[44px] sm:h-8"
                onClick={changeNumber}
                disabled={busy}
              >
                {t("accountPhoneChangeNumber")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-[44px] tabular-nums sm:h-8"
                onClick={() => void send(national)}
                disabled={busy || wait > 0}
              >
                {wait > 0
                  ? t("accountPhoneResendIn", { seconds })
                  : t("accountPhoneResend")}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ErrorLine({ k, example }: { k: MessageKey; example: string }) {
  return (
    <div
      role="alert"
      dir="auto"
      className="rounded bg-red-50 px-3 py-2 text-xs text-red-700"
    >
      {t(k, { example })}
    </div>
  );
}
