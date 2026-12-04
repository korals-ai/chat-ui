import { intlLocale, t, withNodes } from "@/i18n";
import {
  useLastWorkspaceRestart,
  type WorkspaceRestart,
} from "@/lib/workspaceHealth";

const MIB = 1024 ** 2;
const GIB = 1024 ** 3;

// A memory limit in the unit a person set it in: whole or one-decimal GiB,
// MiB below that.
function formatMemoryLimit(bytes: number): string {
  const number = new Intl.NumberFormat(intlLocale(), {
    maximumFractionDigits: 1,
  });
  return bytes >= GIB
    ? t("settingsWorkspaceRestartGiB", { n: number.format(bytes / GIB) })
    : t("settingsWorkspaceRestartMiB", {
        n: number.format(Math.round(bytes / MIB)),
      });
}

// The sentence with `{when}` left for the time element.
function restartSentence(restart: WorkspaceRestart): string {
  if (restart.reason === "out_of_memory") {
    return restart.memory_limit_bytes === null
      ? t("settingsWorkspaceRestartOutOfMemory")
      : t("settingsWorkspaceRestartOutOfMemoryLimit", {
          limit: formatMemoryLimit(restart.memory_limit_bytes),
        });
  }
  return t("settingsWorkspaceRestartCrashed", {
    code: new Intl.NumberFormat(intlLocale(), { useGrouping: false }).format(
      restart.exit_code,
    ),
  });
}

/** For a tenant admin: when and why the workspace last restarted. Renders
 * nothing when it never did, when the route cannot answer, and for a member
 * (who does not ask). */
export default function WorkspaceRestartCard({
  isAdmin,
}: {
  isAdmin: boolean;
}) {
  const restart = useLastWorkspaceRestart(isAdmin);
  if (!restart) return null;
  const stoppedAt = new Date(restart.stopped_at);
  if (Number.isNaN(stoppedAt.getTime())) return null;
  const when = stoppedAt.toLocaleString(intlLocale(), {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <h3 className="font-display text-sm font-medium text-[var(--color-text)]">
        {t("settingsWorkspaceRestartTitle")}
      </h3>
      <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
        {withNodes(restartSentence(restart), {
          when: <time dateTime={restart.stopped_at}>{when}</time>,
        })}
      </p>
    </div>
  );
}
