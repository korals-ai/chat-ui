// The sign-in service's SMS step (Dracowyn/keycloak-phone-provider's REST
// resources under the realm): send a code to a number, then prove it, which
// sets the signed-in Keycloak user's phoneNumber (+ phoneNumberVerified).
// The issuer is served on the provider's own address, so both calls are
// same-origin; the proof rides on the KEYCLOAK_IDENTITY session cookie.

import type { PhoneRule } from "@/auth/phoneNumber";

/** The refusals the SMS step answers with, and UNKNOWN for anything else. */
type SmsErrorCode =
  | "RESEND_TOO_SOON"
  | "SMS_SEND_LIMIT_EXCEEDED"
  | "SMS_SEND_FAILED"
  | "AREA_NOT_SUPPORTED"
  | "PHONE_NUMBER_REQUIRED"
  | "VERIFICATION_CODE_INVALID"
  | "VERIFICATION_CODE_EXPIRED"
  | "VERIFICATION_CODE_REQUIRED"
  | "AUTHENTICATION_REQUIRED"
  | "UNKNOWN";

const KNOWN: ReadonlySet<string> = new Set<SmsErrorCode>([
  "RESEND_TOO_SOON",
  "SMS_SEND_LIMIT_EXCEEDED",
  "SMS_SEND_FAILED",
  "AREA_NOT_SUPPORTED",
  "PHONE_NUMBER_REQUIRED",
  "VERIFICATION_CODE_INVALID",
  "VERIFICATION_CODE_EXPIRED",
  "VERIFICATION_CODE_REQUIRED",
  "AUTHENTICATION_REQUIRED",
]);

export class SmsError extends Error {
  constructor(
    readonly code: SmsErrorCode,
    readonly status: number,
    /** RESEND_TOO_SOON: when a new code may be sent (epoch ms). */
    readonly resendExpires?: number,
  ) {
    super(`SMS step refused: ${status} ${code}`);
  }
}

/** A code sent: when it expires and when a new one may be sent (epoch ms). */
interface CodeSent {
  expiresIn: number;
  resendExpires: number;
}

async function refusal(r: Response): Promise<SmsError> {
  let body: unknown;
  try {
    body = await r.json();
  } catch {
    /* not JSON */
  }
  const o = (body ?? {}) as {
    code?: unknown;
    details?: { resendExpires?: unknown };
  };
  const code =
    typeof o.code === "string" && KNOWN.has(o.code)
      ? (o.code as SmsErrorCode)
      : "UNKNOWN";
  const resend = o.details?.resendExpires;
  return new SmsError(
    code,
    r.status,
    typeof resend === "number" ? resend : undefined,
  );
}

function post(url: string, body: unknown, init: RequestInit = {}) {
  return fetch(url, {
    ...init,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** Texts a code to the national number, under the rule's calling code. */
export async function sendVerificationCode(
  issuer: string,
  rule: PhoneRule,
  national: string,
): Promise<CodeSent> {
  const r = await post(`${issuer}/sms/verification-code`, {
    areaCode: rule.calling_code,
    phoneNumber: national,
  });
  if (!r.ok) throw await refusal(r);
  return (await r.json()) as CodeSent;
}

/** Proves the number with its code; the signed-in user then carries it. */
export async function verifyPhoneNumber(
  issuer: string,
  rule: PhoneRule,
  national: string,
  code: string,
): Promise<void> {
  const r = await post(
    `${issuer}/sms/update-profile`,
    { areaCode: rule.calling_code, phoneNumber: national, smsCode: code },
    { credentials: "include" },
  );
  if (!r.ok) throw await refusal(r);
}
