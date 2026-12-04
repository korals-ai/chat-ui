// The platform layer of instruction files: what every provider's agent is
// told before its provider's own files.
import { useMemo } from "react";

import { t } from "@/i18n";
import { InstructionFiles } from "@/pages/ProviderConsole/InstructionFiles";

import { useStaffClient } from "./useStaffClient";

export function StaffFilesPage() {
  const client = useStaffClient();
  const files = useMemo(() => client.platformFiles(), [client]);
  return (
    <>
      <h1 className="text-lg font-medium">{t("staffFilesTitle")}</h1>
      <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
        {t("staffFilesIntro")}
      </p>
      <InstructionFiles files={files} disabled={false} />
    </>
  );
}
