import { t } from "@/i18n";
import type { App } from "@/lib/apps";

import { appStatus } from "./appLabels";

// The first message of a chat opened from an app to fix or change it. The
// member reads it in the composer and sends it; nothing is sent for them.
// Identifiers, numbers and the operator's report stay as they are (Latin
// digits): the agent acts on them.

// A fence longer than any run of backticks in the report, so a log line
// can't close it early.
function fenced(text: string): string {
  const longest = Math.max(
    0,
    ...Array.from(text.matchAll(/`+/g), (m) => m[0].length),
  );
  const fence = "`".repeat(Math.max(3, longest + 1));
  return `${fence}\n${text}\n${fence}`;
}

export function fixAppRequest(app: App): string {
  const status = appStatus(app);
  const report = [app.ready_reason, app.ready_message]
    .filter((part): part is string => !!part)
    .join(": ");
  const ask =
    status.kind === "failing"
      ? t("appsFixRequestServing", {
          slug: app.slug,
          n: app.current_release,
          serving: status.serving,
        })
      : t("appsFixRequest", { slug: app.slug, n: app.current_release });
  return report ? `${ask}\n\n${t("appsFixReport")}\n${fenced(report)}` : ask;
}

export function changeAppRequest(app: App): string {
  return t("appsChangeRequest", {
    slug: app.slug,
    n: app.current_release,
    url: app.url,
  });
}
