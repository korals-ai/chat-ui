import {
  useAuiState,
  type ToolCallMessagePartComponent,
} from "@assistant-ui/react";
import { Globe } from "lucide-react";
import { useContext } from "react";

import { t } from "@/i18n";
import { helpReason } from "@/lib/askForHelp";
import { CoBrowseChatContext } from "@/lib/coBrowseView";
import { openBrowserViewer } from "@/lib/openBrowserBus";

// The agent's ask_for_help, while it waits: why it needs the person, and the
// way to the browser it waits in. Once answered it is a step like any other.
export const AskForHelpToolUI: ToolCallMessagePartComponent = (part) => {
  const running = useAuiState(
    (s) =>
      (s.message as { status?: { type?: string } } | undefined)?.status
        ?.type === "running",
  );
  if (part.result !== undefined || !running) return null;
  return <HelpRequestCard reason={helpReason(part.args)} />;
};

function HelpRequestCard({ reason }: { reason: string }) {
  const { inControl } = useContext(CoBrowseChatContext);
  return (
    <div
      role="status"
      data-testid="help-card"
      className="my-2 flex items-center gap-3 rounded-lg border border-[var(--color-attention)] bg-[var(--color-attention-soft)] px-3 py-2 text-[13px]"
    >
      <span
        aria-hidden
        className="size-2 shrink-0 rounded-full bg-[var(--color-attention)]"
      />
      <div className="min-w-0 flex-1">
        <div className="font-medium text-[var(--color-attention)]">
          {t("chatHelpCardTitle")}
        </div>
        <p dir="auto" className="text-foreground">
          {inControl ? t("chatHelpCardInControl") : reason}
        </p>
      </div>
      {!inControl && (
        <button
          type="button"
          onClick={openBrowserViewer}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[var(--color-attention)] px-2.5 py-1 text-caption font-medium text-[var(--color-background)] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] pointer-coarse:min-h-11"
        >
          <Globe aria-hidden className="size-3.5" />
          {t("openBrowser")}
        </button>
      )}
    </div>
  );
}
