export type NumberSign = "positive" | "negative" | "zero";

type SignedNumberMatch = {
  start: number;
  end: number;
  sign: NumberSign;
};

type CellNumber = {
  sign: NumberSign;
  explicit: boolean;
};

const DIGIT = "[0-9\\u06F0-\\u06F9\\u0660-\\u0669]";
const SEPARATOR = "[.,\\u066B\\u066C]";
const NUMBER = `${DIGIT}+(?:${SEPARATOR}${DIGIT}+)*`;
const PERCENT = "[%\\u066A]";
const MINUS_CHARS = "\\-\\u2212\\u2013";
const SIGN = `[+${MINUS_CHARS}]`;

const IN_TEXT = new RegExp(
  `(?<![\\p{L}\\p{N}\\p{M}_/\\\\.,:=<>^*+${MINUS_CHARS}\\u066B\\u066C])` +
    `(${SIGN})(${NUMBER})${PERCENT}?` +
    `(?![\\p{L}\\p{N}\\p{M}_/\\\\@]|${SEPARATOR}[\\p{L}\\p{N}]|[\\s${MINUS_CHARS}]${DIGIT})`,
  "gu",
);

const WHOLE_CELL = new RegExp(
  `^(?:(${SIGN})?(${NUMBER})${PERCENT}?|\\((${NUMBER})${PERCENT}?\\))$`,
  "u",
);

function isZero(number: string): boolean {
  return !/[1-9۱-۹١-٩]/u.test(number);
}

function signOf(signChar: string | undefined, number: string): NumberSign {
  if (isZero(number)) return "zero";
  return signChar !== undefined && signChar !== "+" ? "negative" : "positive";
}

export function findSignedNumbers(text: string): SignedNumberMatch[] {
  const matches: SignedNumberMatch[] = [];
  for (const m of text.matchAll(IN_TEXT)) {
    matches.push({
      start: m.index,
      end: m.index + m[0].length,
      sign: signOf(m[1], m[2]!),
    });
  }
  return matches;
}

export function parseCellNumber(text: string): CellNumber | null {
  const m = WHOLE_CELL.exec(text.trim());
  if (!m) return null;
  const parenthesized = m[3];
  if (parenthesized !== undefined) {
    return {
      sign: isZero(parenthesized) ? "zero" : "negative",
      explicit: true,
    };
  }
  return { sign: signOf(m[1], m[2]!), explicit: m[1] !== undefined };
}

function toLatinDigits(text: string): string {
  return text.replace(/[۰-۹٠-٩]/gu, (d) => {
    const code = d.codePointAt(0)!;
    return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
  });
}

export function parseCellValue(text: string): number | null {
  const m = WHOLE_CELL.exec(text.trim());
  if (!m) return null;
  const parenthesized = m[3] !== undefined;
  let digits = toLatinDigits(m[2] ?? m[3]!)
    .replace(/[,٬]/gu, "")
    .replace(/٫/gu, ".");
  if (digits.split(".").length > 2) digits = digits.replace(/\./g, "");
  const value = Number(digits);
  const negative = parenthesized || (m[1] !== undefined && m[1] !== "+");
  return negative ? -value : value;
}
