// The lead's hand-off to a role (Claude Code's Agent tool, Task before 2.1),
// drawn as AI Elements' Task (vercel/ai-elements packages/elements/src/task.tsx):
// a collapsible header naming the work, the role's steps under it. The steps
// come through assistant-ui's sub-agent shape: the call's nested messages
// (ToolCallMessagePart.messages), rendered with PartPrimitive.Messages
// (assistant-ui's docs/tools/multi-agent.mdx). Built-in roles (general-purpose, Explore)
// and the provider's or team's own draw the same way; each wears its
// identity (AgentAvatar and colour, lib/agentIdentity.ts).
import {
  MessagePartPrimitive,
  MessagePrimitive,
  useAuiState,
  type ToolCallMessagePartComponent,
} from "@assistant-ui/react";
import { ChevronRight } from "lucide-react";
import { useState, type FC } from "react";

import { AgentAvatar } from "@/components/agent/AgentAvatar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/Collapsible";
import { t, type MessageKey } from "@/i18n";
import type { TaskState } from "@/lib/chatSession/types";
import { detectDir } from "@/lib/detectDir";
import {
  roleCallFromArgs,
  roleReport,
  roleRunState,
  type RoleRunState,
} from "@/lib/roleDelegation";
import { ui } from "@/lib/runtimeConfig";
import { useAgentIdentityByName } from "@/lib/useAgentIdentity";
import { agentColorStyle } from "@/lib/agentIdentity";
import {
  partIsActivity,
  turnStepsFromParts,
} from "@/lib/turnActivityFromParts";
import { MARK } from "@/lib/turnProgress";
import { cn } from "@/lib/utils";

import { StepRun, TURN_ACTIVITY_GROUP } from "./TurnActivity";

const STATE_LABEL: Record<RoleRunState, MessageKey> = {
  running: "chatRoleWorking",
  background: "chatRoleBackground",
  completed: "chatRoleDone",
  failed: "chatRoleFailed",
  stopped: "chatRoleStopped",
};

type NestedMessage = {
  content?: readonly { type: string; text?: string }[];
  metadata?: { custom?: { task?: TaskState | null } };
};

function nestedRun(messages: readonly unknown[] | undefined): {
  task: TaskState | undefined;
  lastText: string | null;
} {
  const message = messages?.[0] as NestedMessage | undefined;
  const task = message?.metadata?.custom?.task ?? undefined;
  const texts = (message?.content ?? []).filter(
    (part) => part.type === "text" && typeof part.text === "string",
  );
  const last = texts.at(-1)?.text?.trim();
  return { task, lastText: last ? last : null };
}

// Summary installs (ui.activity) show no steps, and a hand-off is one.
export const RoleActivityToolUI: ToolCallMessagePartComponent = (part) =>
  ui().activity === "summary" ? null : (
    <RoleActivityCard
      args={part.args}
      result={part.result}
      isError={part.isError === true}
      messages={part.messages}
    />
  );

const RoleActivityCard: FC<{
  args: unknown;
  result: unknown;
  isError: boolean;
  messages: readonly unknown[] | undefined;
}> = ({ args, result, isError, messages }) => {
  const turnRunning = useAuiState(
    (s) =>
      (s.message as { status?: { type?: string } } | undefined)?.status
        ?.type === "running",
  );
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const { role, description } = roleCallFromArgs(args);
  const { task, lastText } = nestedRun(messages);
  const state = roleRunState({ result, isError, task, turnRunning });
  const live = state === "running";
  const report = roleReport({ result, task, lastText });
  const open = userOpen ?? live;
  const hasDetail = messages !== undefined || report !== null;
  // The role's face and colour from its file; a built-in role has no file
  // and shows its initials on a colour hashed from its name.
  const agent = useAgentIdentityByName(role);

  return (
    <Collapsible
      open={hasDetail && open}
      onOpenChange={setUserOpen}
      data-testid="role-activity"
      data-role-name={role}
      data-role-state={state}
      data-agent-color={agent.color}
      style={agentColorStyle(agent.color)}
      className="my-1 text-[12px]"
    >
      <CollapsibleTrigger
        disabled={!hasDetail}
        className="flex max-w-full items-center gap-1.5 rounded text-start text-[var(--color-text-dim)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] disabled:hover:text-[var(--color-text-dim)]"
      >
        <RoleDot state={state} />
        <AgentAvatar agent={agent} size="xs" />
        <bdi dir="ltr" className="shrink-0 font-medium text-[var(--agent)]">
          {role}
        </bdi>
        {description && (
          <bdi dir={detectDir(description)} className="min-w-0 truncate">
            {description}
          </bdi>
        )}
        <span
          className={cn(
            "shrink-0",
            state === "failed" && "text-destructive",
            live && "ui-text-shimmer text-foreground",
          )}
        >
          {t(STATE_LABEL[state])}
        </span>
        {hasDetail && (
          <ChevronRight
            aria-hidden
            className={cn(
              "ui-flip-rtl size-3 shrink-0 opacity-60 transition-transform duration-150",
              open && "ui-turned rotate-90",
            )}
          />
        )}
      </CollapsibleTrigger>
      {hasDetail && (
        <CollapsibleContent
          aria-label={t("chatRoleStepsLabel", { role })}
          className="mt-1 ms-[0.2em] border-s border-[var(--color-border)] ps-3"
        >
          <MessagePartPrimitive.Messages>
            {() => <RoleSteps live={live} />}
          </MessagePartPrimitive.Messages>
          {report && (
            <span
              data-testid="role-report"
              className={cn(
                "flex min-w-0 items-baseline gap-1.5",
                state === "failed"
                  ? "text-destructive"
                  : "text-[var(--color-text-dim)]",
              )}
            >
              <span aria-hidden className="shrink-0 font-mono opacity-60">
                {MARK.result}
              </span>
              <bdi
                dir={detectDir(report)}
                className="line-clamp-2 min-w-0 whitespace-pre-wrap"
              >
                {report}
              </bdi>
            </span>
          )}
        </CollapsibleContent>
      )}
    </Collapsible>
  );
};

// The role's own run, inside its nested message: its steps as the reply's
// step rows, and a role it hands off to in turn as another card. Its text is
// not the lead's answer, so only the report line above shows it.
const RoleSteps: FC<{ live: boolean }> = ({ live }) => (
  <MessagePrimitive.GroupedParts groupBy={groupRoleParts} indicator="never">
    {({ part }) => {
      switch (part.type) {
        case TURN_ACTIVITY_GROUP:
          return <RoleStepRun indices={part.indices} live={live} />;
        case "tool-call":
          return part.toolUI ?? null;
        default:
          return <></>;
      }
    }}
  </MessagePrimitive.GroupedParts>
);

const RoleStepRun: FC<{ indices: readonly number[]; live: boolean }> = ({
  indices,
  live,
}) => {
  const content = useAuiState((s) => s.message?.content ?? []);
  return (
    <StepRun
      steps={turnStepsFromParts(content, indices)}
      live={live}
      turnRunning={live}
      summary={false}
    />
  );
};

const groupRoleParts = (part: {
  type: string;
}): [typeof TURN_ACTIVITY_GROUP] | null =>
  partIsActivity(part) ? [TURN_ACTIVITY_GROUP] : null;

const RoleDot: FC<{ state: RoleRunState }> = ({ state }) => (
  <span
    aria-hidden
    className={cn(
      "inline-block size-1.5 shrink-0 rounded-full",
      state === "running" &&
        "animate-pulse bg-[var(--color-text-dim)] motion-reduce:animate-none",
      (state === "background" || state === "stopped") &&
        "bg-[var(--color-text-dim)]",
      state === "completed" && "bg-[var(--color-success)]",
      state === "failed" && "bg-destructive",
    )}
  />
);
