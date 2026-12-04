// Copied from assistant-ui/assistant-ui packages/ui/src/components/react/assistant-ui/elements/agent-card.tsx at c21c46d0cdef039ec1377eefa3f01507df22453c
// Copied from assistant-ui/assistant-ui packages/ui/src/components/react/assistant-ui/elements/surfaces.tsx at c21c46d0cdef039ec1377eefa3f01507df22453c
// AgentCard; paper, field, mono
// Changed: named AgentProfileCard and takes one AgentIdentity (lib/agentIdentity.ts) plus a read-only flag instead of the A2A fields; no "use client".
// Changed: the bot-icon square is AgentAvatar; the version badge and provider line are the read-only label and the description.
// Changed: the skills rows are the agent's starters; a greeting line sits under the description.
// Changed: the endpoint/model footer is the role's model and tools, shown only when the file sets them; no Connect button.
// Changed: copy comes from i18n; each text gets its own direction (dir="auto" / <bdi>); max-w-sm is max-w-xl; the name is text-sm and mono is text-caption (13.5px and 11px are off the type scale).
import type { ComponentProps } from "react";

import { t } from "@/i18n";
import { agentColorStyle, type AgentIdentity } from "@/lib/agentIdentity";
import { cn } from "@/lib/utils";

import { AgentAvatar } from "./AgentAvatar";

const paper = "bg-background border border-border/60 dark:bg-popover";
const field =
  "bg-foreground/[0.04] forced-colors:border dark:bg-foreground/[0.06]";
const mono = "font-mono text-caption tracking-tight";

// An agent role's profile, shown above its file when it is opened: who the
// agent is, what to ask it, and what it runs with.
export function AgentProfileCard({
  agent,
  readOnly,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  agent: AgentIdentity;
  readOnly: boolean;
}) {
  const footer = agent.model !== null || agent.tools.length > 0;
  return (
    <div
      data-slot="agent-card"
      data-testid="agent-profile"
      data-agent-color={agent.color}
      style={agentColorStyle(agent.color)}
      className={cn(
        paper,
        "flex w-full max-w-xl flex-col gap-3.5 rounded-[20px] p-4",
        className,
      )}
      {...props}
    >
      <div className="flex items-start gap-3">
        <AgentAvatar agent={agent} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-baseline gap-2">
            <bdi dir="ltr" className="truncate text-sm font-medium">
              {agent.name}
            </bdi>
            {readOnly && (
              <span className={cn(mono, "shrink-0 text-muted-foreground")}>
                {t("agentProfileReadOnly")}
              </span>
            )}
          </span>
          {agent.description && (
            <span
              dir="auto"
              className="text-xs leading-relaxed text-muted-foreground"
            >
              {agent.description}
            </span>
          )}
        </div>
      </div>

      {agent.greeting && (
        <p
          dir="auto"
          data-testid="agent-profile-greeting"
          className="text-xs leading-relaxed text-foreground/80"
        >
          {agent.greeting}
        </p>
      )}

      {agent.starters.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-caption text-muted-foreground">
            {t("agentProfileStarters")}
          </span>
          <ul className="flex flex-col gap-1.5">
            {agent.starters.map((starter) => (
              <li
                key={starter}
                dir="auto"
                className={cn(
                  field,
                  "w-fit max-w-full truncate rounded-md px-2 py-0.5 text-xs text-muted-foreground",
                )}
              >
                {starter}
              </li>
            ))}
          </ul>
        </div>
      )}

      {footer && (
        <div className="flex items-center gap-2 border-t border-foreground/[0.07] pt-3">
          <span
            dir="ltr"
            className={cn(
              mono,
              "min-w-0 flex-1 truncate text-muted-foreground",
            )}
          >
            {agent.tools.length > 0 &&
              t("agentProfileTools", { tools: agent.tools.join(", ") })}
          </span>
          {agent.model !== null && (
            <span
              dir="ltr"
              className={cn(mono, "shrink-0 text-muted-foreground")}
            >
              {agent.model}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
