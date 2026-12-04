import { t, type MessageKey } from "@/i18n";
import { APEX_REFUSALS, type Refusal } from "@/lib/addresses";

// The refusal codes of the names and domains API in the
// person's words; any other refusal shows the API's own text.
const BY_CODE: Record<string, MessageKey> = {
  name_taken: "settingsAddrErrNameTaken",
  name_reserved: "settingsAddrErrNameReserved",
  name_invalid: "settingsAddrErrNameInvalid",
  name_is_main: "settingsAddrErrNameIsMain",
  last_name: "settingsAddrErrLastName",
  host_taken: "settingsAddrErrHostTaken",
  host_not_owned: "settingsAddrErrHostNotOwned",
  last_address: "settingsAddrErrLastAddress",
};

export function isApexRefusal(e: Refusal | null | undefined): boolean {
  return !!e?.code && APEX_REFUSALS.has(e.code);
}

export function refusalText(e: Refusal): string {
  if (isApexRefusal(e)) return t("settingsAddrErrApex");
  const key = e.code ? BY_CODE[e.code] : undefined;
  return key ? t(key) : (e.detail ?? e.message);
}
