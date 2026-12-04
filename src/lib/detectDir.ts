const RTL_CHARS = /[֑-߿ࡠ-ࣿ‏יִ-﷿ﹰ-﻾]/g;
// Both Arabic-Indic digit ranges sit inside the range above but are neutral
// like 0-9: "١٢٣" inside an English line must not outvote the English.
const RTL_DIGITS = /[٠-٩۰-۹]/g;
const LTR_CHARS = /[A-Za-zÀ-ʯͰ-ӿ]/g;
// Links and email addresses keep their own direction and never decide a block's.
const ADDRESSES = /\bhttps?:\/\/\S+|\bwww\.\S+|[\w.+-]+@[\w-]+\.[\w.-]+/g;

// A block's base direction by majority script, so a right-to-left sentence
// that opens with a Latin word still reads right-to-left.
export function detectDir(text: string): "rtl" | "ltr" {
  const voting = text.replace(ADDRESSES, " ");
  const rtl =
    (voting.match(RTL_CHARS)?.length ?? 0) -
    (voting.match(RTL_DIGITS)?.length ?? 0);
  const ltr = voting.match(LTR_CHARS)?.length ?? 0;
  return rtl > ltr ? "rtl" : "ltr";
}
