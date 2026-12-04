import { t } from "@/i18n";
import CommandLinePanel from "@/pages/Workspace/commandLine/CommandLinePanel";

import { PageFrame } from "../PageFrame";

export function CommandLinePage() {
  return (
    <PageFrame
      testId="cli-page"
      title={t("commandLine")}
      scope={t("commandLineScope")}
      description={t("commandLineDescription")}
    >
      <CommandLinePanel />
    </PageFrame>
  );
}
