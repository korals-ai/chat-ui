// A mobile number as people type it, read into the one form the sign-in
// service's SMS sender accepts: the calling code plus the national number.
// Which country a platform accepts is platform data (public-config's
// platform.phone_rule), never code: identity validates the rule, and reads
// an example number the same way.

/** The country a phone platform signs people up from. */
export interface PhoneRule {
  /** The country calling code, digits only ("44"). */
  calling_code: string;
  /** An anchored pattern a national mobile number matches ("^7[0-9]{9}$"). */
  mobile_pattern: string;
  /** A number the form shows as its placeholder ("07700 900123"). */
  example: string;
}

// Extended Arabic-Indic (U+06F0–U+06F9) and Arabic-Indic (U+0660–U+0669)
// digits.
function latinDigits(raw: string): string {
  return raw.replace(/[۰-۹٠-٩]/g, (d) => {
    const code = d.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
}

/**
 * The national number of a mobile from the rule's country written any
 * common way: Arabic-Indic digits of either range, spaces, dashes, dots or brackets,
 * and +<code>, 00<code>, <code> or a trunk 0 in front; null for anything
 * else.
 */
export function nationalMobile(raw: string, rule: PhoneRule): string | null {
  const latin = latinDigits(raw).replace(/[\s\-.()\u200c\u200e\u200f]/g, "");
  if (!/^\+?[0-9]+$/.test(latin)) return null;
  const digits = latin.replace("+", "");
  const pattern = new RegExp(rule.mobile_pattern);
  const code = rule.calling_code;
  const candidates: string[] = [];
  if (latin.startsWith("+")) {
    if (!digits.startsWith(code)) return null;
    candidates.push(digits.slice(code.length));
  } else {
    candidates.push(digits);
    for (const prefix of [`00${code}`, code, "0"]) {
      if (digits.startsWith(prefix))
        candidates.push(digits.slice(prefix.length));
    }
  }
  return candidates.find((c) => pattern.test(c)) ?? null;
}

/** The number shown back, grouped in threes: +44 770 090 0123. */
export function displayMobile(national: string, rule: PhoneRule): string {
  const groups = national.match(/.{1,3}/g) ?? [national];
  // A last group of one digit joins the one before it.
  if (groups.length > 1 && groups[groups.length - 1]!.length === 1) {
    const last = groups.pop()!;
    groups[groups.length - 1] += last;
  }
  return `+${rule.calling_code} ${groups.join(" ")}`;
}

/** The rule's example number in the UI locale's digits. */
export function exampleMobile(
  rule: PhoneRule,
  locale: string | undefined,
): string {
  const digits = new Intl.NumberFormat(locale, { useGrouping: false });
  return rule.example.replace(/[0-9]/g, (d) => digits.format(Number(d)));
}

/** A six-digit SMS code with Arabic-Indic digits read as Latin; null
 *  until it is exactly six digits. */
export function smsCode(raw: string): string | null {
  const n = latinDigits(raw).replace(/\s/g, "");
  return /^[0-9]{6}$/.test(n) ? n : null;
}
