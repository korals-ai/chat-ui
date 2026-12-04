// Copied from assistant-ui/assistant-ui packages/ui/src/components/react/assistant-ui/elements/memory-chips.tsx at c21c46d0cdef039ec1377eefa3f01507df22453c
// Copied from assistant-ui/assistant-ui packages/ui/src/components/react/assistant-ui/elements/surfaces.tsx at c21c46d0cdef039ec1377eefa3f01507df22453c
// MemoryChips (one "existing" chip and its forget button); field, ghostButton
// Changed: named ComposerAgentToken and holds one AgentIdentity (lib/agentIdentity.ts): the chip leads with AgentAvatar and its text is the agent's name; no list, heading or "added" tint; no "use client".
// Changed: the forget button is the remove button, labelled from i18n; pr/pl are pe/ps; no entrance animation (one token, picked by the member).
// Changed: the name reads left to right and truncates; the remove button is 20px with a 44px touch target (pointer-coarse); ghostButton's own focus ring is the app's (accent, 2px).
import type { ComponentProps } from "react";
import { XIcon } from "lucide-react";

import { t } from "@/i18n";
import type { AgentIdentity } from "@/lib/agentIdentity";
import { cn } from "@/lib/utils";

import { AgentAvatar } from "./AgentAvatar";

const field =
  "bg-foreground/[0.04] forced-colors:border dark:bg-foreground/[0.06]";
const ghostButton =
  "flex items-center justify-center rounded-full text-muted-foreground outline-hidden transition-[background-color,color,scale] duration-150 hover:bg-foreground/[0.06] hover:text-foreground/90 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] motion-reduce:transition-none dark:hover:bg-foreground/[0.09]";

// The agent the chat being started will run as, shown inside the composer.
// Removing it returns the new chat to the default assistant.
export function ComposerAgentToken({
  agent,
  onRemove,
  className,
  ...props
}: Omit<ComponentProps<"span">, "children"> & {
  agent: AgentIdentity;
  onRemove: () => void;
}) {
  return (
    <span
      data-testid="composer-agent-token"
      data-agent-color={agent.color}
      className={cn(
        field,
        "flex w-fit max-w-full items-center gap-1.5 rounded-full p-1 text-xs text-foreground",
        className,
      )}
      {...props}
    >
      <AgentAvatar
        agent={agent}
        size="sm"
        label={t("starterAgentLabel")}
        className="rounded-full"
      />
      <bdi dir="ltr" className="min-w-0 truncate font-medium">
        {agent.name}
      </bdi>
      <button
        type="button"
        aria-label={t("composerAgentRemove", { name: agent.name })}
        onClick={onRemove}
        className={cn(
          ghostButton,
          "relative size-5 shrink-0 pointer-coarse:after:absolute pointer-coarse:after:-inset-4 [&_svg]:size-3",
        )}
      >
        <XIcon aria-hidden />
      </button>
    </span>
  );
}
