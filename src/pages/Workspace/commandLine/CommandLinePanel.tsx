import type { ReactNode } from "react";
import { Check, Copy } from "lucide-react";

import { t } from "@/i18n";
import { apiBaseUrl, providerSlug } from "@/lib/runtimeConfig";
import { useCopyToClipboard } from "@/lib/useCopyToClipboard";

function CommandRow({
  label,
  command,
  hint,
}: {
  label: string;
  command: string;
  hint?: string;
}) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  return (
    <div>
      <div className="text-xs font-medium text-[var(--color-text-muted)]">
        {label}
      </div>
      <div className="mt-1 flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-2">
        <code
          dir="ltr"
          className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs"
        >
          {command}
        </code>
        <button
          type="button"
          aria-label={t("settingsCliCopyCommand", { label })}
          onClick={() => void copyToClipboard(command)}
          className="shrink-0 rounded p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]"
        >
          {isCopied ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
      {hint && (
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">{hint}</p>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-[13px] font-medium text-[var(--color-text)]">
        {title}
      </h2>
      {children}
    </section>
  );
}

// The one-liners the koral's address serves at /cli and /cli.ps1 (its API
// origin: the page's own on the platform's copy, the koral's address on an
// owner's own copy, which serves no /cli) install the CLI under the
// provider's own name; the commands below use that name.
export default function CommandLinePanel() {
  const site = apiBaseUrl();
  const name = providerSlug();
  return (
    <div className="space-y-5">
      <Group title={t("commandLineInstall")}>
        <CommandRow
          label={t("settingsCliMacLinux")}
          command={`curl -fsSL ${site}/cli | sh`}
        />
        <CommandRow
          label={t("settingsCliWindows")}
          command={`irm ${site}/cli.ps1 | iex`}
        />
      </Group>
      <Group title={t("commandLineUse")}>
        <CommandRow
          label={t("commandLineSignIn")}
          command={`${name} login`}
          hint={t("commandLineSignInHint")}
        />
        <CommandRow
          label={t("commandLineChat")}
          command={`${name} chat`}
          hint={t("commandLineChatHint")}
        />
        <CommandRow
          label={t("commandLineVsCode")}
          command={`${name} code`}
          hint={t("commandLineVsCodeHint")}
        />
        <CommandRow
          label={t("commandLineSsh")}
          command={`${name} ssh config`}
          hint={t("commandLineSshHint")}
        />
        <CommandRow
          label={t("commandLineHelp")}
          command={`${name} --help`}
          hint={t("commandLineHelpHint")}
        />
      </Group>
    </div>
  );
}
