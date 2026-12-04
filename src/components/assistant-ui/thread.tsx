// Copied from assistant-ui/assistant-ui packages/ui/src/components/assistant-ui/thread.tsx at @assistant-ui/react@0.14.7
// Thread, ThreadMessage, ThreadScrollToBottom, ThreadWelcome, ThreadSuggestions, ThreadSuggestionItem, Composer, ComposerAction, MessageError, AssistantMessage, AssistantActionBar, UserMessage
// Changed: about a third of the upstream lines remain; strings go through t() and colours use the app tokens throughout.
// Changed: Thread takes chatId, beforeComposer and a pendingMessage bubble; the viewport is top-anchored with the history pager on top.
// Changed: no edit composer, user action bar or branch picker (the chat is one linear session).
// Changed: ThreadWelcome and ThreadSuggestions are exported for the new-chat screen (EmptyChatState); Thread renders them only for a chat with an agent that has no message yet (AgentThreadWelcome).
// Changed: ThreadWelcome is the greeting alone (install heading or i18n line, optional subtext); the suggestions render beside the composer. With an agent, its avatar and name lead the greeting.
// Changed: ThreadSuggestionItem fills the composer (no send), clamps the description to two lines and calls onPick (focus the composer); the cards use the app tokens.
// Changed: ThreadSuggestionItem leads its title with a labelled skill icon when isSkill names its prompt; ThreadSuggestions ends with one AgentStarterCard per agent a chat can run as (avatar, colour, description), which picks the agent and fills nothing.
// Changed: ThreadMessage also renders the summary marker after a compaction.
// Changed: the composer is MentionInput with per-chat drafts, pasted-file upload, owner-only and billing send blocks, attach/connectors/voice/session buttons.
// Changed: AssistantMessage groups tool parts into the turn activity timeline, shows tool approvals, images as a gallery, and the turn time.
// Changed: AssistantMessage shows a finished reply's written files as file cards (MessageFileCards).
// Changed: AssistantMessage leads with the avatar of the agent the chat runs as (ChatAgentContext) in place of the brand mark.
// Changed: the last reply of a finished turn carries the feedback row (FeedbackRow).
// Changed: the composer carries the Plan switch (ComposerPlanToggle) and, while it is on, its notice.
// Changed: UserMessage renders UserMessageText with its sent time; message direction comes from its text.
import {
  ActionBarPrimitive,
  AuiIf,
  ComposerPrimitive,
  ErrorPrimitive,
  MessagePrimitive,
  SuggestionPrimitive,
  ThreadPrimitive,
  useAui,
  useAuiState,
} from "@assistant-ui/react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  CopyIcon,
  ScrollTextIcon,
  SparklesIcon,
  SquareIcon,
} from "lucide-react";
import {
  lazy,
  Suspense,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type FC,
  type ReactNode,
} from "react";
import { CoBrowseChatContext } from "@/lib/coBrowseView";
import { useNavigate } from "react-router-dom";

import { AssistantMessageTime } from "@/components/assistant-ui/AssistantMessageTime";
import { AgentAvatar } from "@/components/agent/AgentAvatar";
import { BrandMark } from "@/components/BrandMark";
import { t, type MessageKey } from "@/i18n";
import { ThreadHistoryPager } from "@/components/assistant-ui/HistoryPager";
import { MarkdownText } from "@/components/assistant-ui/markdown-text";
import { MentionInput } from "@/components/assistant-ui/MentionInput";
import { TooltipIconButton } from "@/components/assistant-ui/tooltip-icon-button";
import { UserMessageText } from "@/components/assistant-ui/UserMessageText";
import { PendingUserBubble } from "@/components/assistant-ui/PendingUserBubble";
import {
  useSendBlockReason,
  useSendBlocked,
  type SendBlockReason,
} from "@/auth/useMe";
import { Button } from "@/components/ui/Button";
import { useCurrentChatActor } from "@/hooks/useChatActor";
import { useCurrentChatAgent } from "@/hooks/useChatAgent";
import { ownerOnlySendReason } from "@/lib/chatAccess";
import {
  COMPOSER_ACTIONS_CLASS,
  COMPOSER_END_ACTIONS_CLASS,
  COMPOSER_INPUT_CLASS,
  COMPOSER_SEND_CLASS,
  COMPOSER_SHELL_CLASS,
} from "@/components/ui/composerShell";
import {
  useComposerAttachmentsContext,
  useRegisterComposerInsert,
} from "@/lib/composerAttachmentsContext";
import { readChatDraft, saveChatDraft } from "@/lib/composerDrafts";
import { agentColorStyle, type AgentIdentity } from "@/lib/agentIdentity";
import { cn } from "@/lib/utils";
import { filesToUploads, namePastedFiles } from "@/lib/upload";
import {
  fileOpsFromParts,
  isImagePath,
  workspaceImagePath,
} from "@/lib/fileOps";
import { messageDirFromParts } from "@/lib/messageDir";
import { ui } from "@/lib/runtimeConfig";
import { formatSentAt } from "@/lib/formatSentAt";
import {
  awaitingUserAnswer,
  isActivityPart,
  isLastActivityRun,
  partIsActivity,
  partsHaveVisibleContent,
  turnStepsFromParts,
} from "@/lib/turnActivityFromParts";
import {
  StepRun,
  TURN_ACTIVITY_GROUP,
  TurnStatusLine,
  WorkedFor,
} from "@/components/assistant-ui/TurnActivity";
import { latestTodos, turnDurationMs } from "@/lib/turnProgress";
import { ToolApprovalPrompt } from "@/components/assistant-ui/ToolApprovalPrompt";
import { ImageGallery } from "@/components/assistant-ui/ImageGallery";
import { MessageFileCards } from "@/components/assistant-ui/MessageFileCards";
import { ComposerAttachAui } from "@/pages/Workspace/ComposerAttach";
import { useUploadAndAttach } from "@/pages/Workspace/useUploadAndAttach";
import { ComposerLeftActions } from "@/pages/Workspace/ComposerLeftActions";
import { ComposerConnectorsButton } from "@/pages/Workspace/ConnectorsMenu";
import { ComposerSessionOptsButton } from "@/pages/Workspace/ComposerSessionOpts";
import { ComposerVoiceButton } from "@/pages/Workspace/ComposerVoiceButton";
import {
  ComposerPlanNotice,
  ComposerPlanToggle,
} from "@/pages/Workspace/ComposerPlanToggle";
import { useIsMobile } from "@/lib/useIsMobile";

// The feedback row loads with the first finished reply, not with first paint.
const FeedbackRow = lazy(() =>
  import("@/components/assistant-ui/FeedbackRow").then((m) => ({
    default: m.FeedbackRow,
  })),
);

export const Thread: FC<{
  chatId: string;
  beforeComposer?: ReactNode;
  pendingMessage?: string | null;
  /** True once the chat's history has arrived and holds nothing: an empty
   * thread is then a chat with no message, not one still loading. */
  historyEmpty?: boolean;
}> = ({
  chatId,
  beforeComposer,
  pendingMessage = null,
  historyEmpty = false,
}) => {
  return (
    <ThreadPrimitive.Root
      className="@container flex h-full flex-col bg-background"
      style={{
        ["--thread-max-width" as string]: "55.44rem",
      }}
    >
      <ThreadPrimitive.Viewport
        turnAnchor="top"
        autoScroll
        data-chat-viewport
        className="relative flex flex-1 flex-col overflow-x-auto overflow-y-scroll scroll-smooth"
      >
        <div className="mx-auto flex w-full max-w-(--thread-max-width) flex-1 flex-col px-4 pt-4">
          <ThreadHistoryPager />
          <div className="mb-10 flex flex-col gap-y-3.5 empty:hidden">
            <ThreadPrimitive.Messages>
              {() => <ThreadMessage />}
            </ThreadPrimitive.Messages>
            {pendingMessage && <PendingFirstMessage text={pendingMessage} />}
          </div>
          {historyEmpty && !pendingMessage && <AgentThreadWelcome />}

          <ThreadPrimitive.ViewportFooter className="sticky bottom-0 mt-auto flex flex-col gap-4 overflow-visible bg-background pb-4 md:pb-6">
            <ThreadScrollToBottom />
            {beforeComposer}
            <Composer chatId={chatId} />
          </ThreadPrimitive.ViewportFooter>
        </div>
      </ThreadPrimitive.Viewport>
    </ThreadPrimitive.Root>
  );
};

// A chat that runs as an agent and has no message yet opens on the agent's
// greeting and its starters (the runtime's suggestions, RuntimeProvider).
const AgentThreadWelcome: FC = () => {
  const agent = useCurrentChatAgent();
  const rootRef = useRef<HTMLDivElement | null>(null);
  if (!agent) return null;
  const focusComposer = () =>
    rootRef.current
      ?.closest("[data-chat-viewport]")
      ?.querySelector<HTMLElement>("[data-mention-input]")
      ?.focus();
  return (
    <AuiIf condition={(s) => s.thread.isEmpty}>
      <div
        ref={rootRef}
        data-testid="agent-thread-welcome"
        className="flex flex-1 flex-col items-center justify-center gap-6 pb-10"
      >
        <ThreadWelcome
          agent={agent}
          greeting={agent.greeting ?? t("starterGreeting")}
        />
        <ThreadSuggestions onPick={focusComposer} />
      </div>
    </AuiIf>
  );
};

const PendingFirstMessage: FC<{ text: string }> = ({ text }) => {
  const delivered = useAuiState((s) =>
    s.thread.messages.some((m) => m.role === "user"),
  );
  return delivered ? null : <PendingUserBubble text={text} />;
};

const ThreadMessage: FC = () => {
  const role = useAuiState((s) => s.message?.role);
  const isSummaryMarker = useAuiState((s) =>
    Boolean(
      (s.message?.metadata?.custom as { summaryMarker?: boolean } | undefined)
        ?.summaryMarker,
    ),
  );

  if (isSummaryMarker) return <SummaryMarker />;
  if (role === "user") return <UserMessage />;
  return <AssistantMessage />;
};

const SummaryMarker: FC = () => {
  return (
    <div
      data-role="summary-marker"
      className="fade-in flex animate-in items-center gap-3 px-2 text-[12px] text-[var(--color-text-dim)] duration-150"
    >
      <span className="h-px flex-1 bg-[var(--color-border)]" />
      <span className="flex items-center gap-1.5 text-center">
        <ScrollTextIcon className="size-3.5 shrink-0 opacity-70" />
        {t("chatSummaryMarker")}
      </span>
      <span className="h-px flex-1 bg-[var(--color-border)]" />
    </div>
  );
};

const ThreadScrollToBottom: FC = () => {
  return (
    <ThreadPrimitive.ScrollToBottom asChild>
      <TooltipIconButton
        tooltip={t("scrollToBottom")}
        variant="outline"
        className="absolute -top-12 z-10 self-center rounded-full p-4 disabled:invisible"
      >
        <ArrowDownIcon />
      </TooltipIconButton>
    </ThreadPrimitive.ScrollToBottom>
  );
};

// The new-chat greeting. The install's heading wins; without one, a short
// neutral line (never a brand name). A chat with an agent leads with the
// agent's avatar and name, and the greeting is the agent's own.
export const ThreadWelcome: FC<{
  greeting: string;
  subtext?: string;
  agent?: AgentIdentity | null;
}> = ({ greeting, subtext, agent = null }) => {
  return (
    <div className="aui-thread-welcome-root flex flex-col items-center px-4 text-center">
      {agent && (
        <div
          data-testid="welcome-agent"
          data-agent-color={agent.color}
          className="mb-4 flex flex-col items-center gap-2"
        >
          <AgentAvatar agent={agent} size="xl" />
          <bdi
            dir="ltr"
            className="text-sm font-medium text-[var(--color-text-dim)]"
          >
            {agent.name}
          </bdi>
        </div>
      )}
      <h2
        dir="auto"
        className="aui-thread-welcome-message-inner fade-in slide-in-from-bottom-1 animate-in fill-mode-both font-display text-display font-medium text-balance text-[var(--color-text)] duration-200 motion-reduce:animate-none"
      >
        {greeting}
      </h2>
      {subtext && (
        <p
          dir="auto"
          data-testid="empty-chat-subtext"
          className="aui-thread-welcome-message-inner fade-in slide-in-from-bottom-1 animate-in fill-mode-both mt-2 max-w-[60ch] text-lead text-pretty text-[var(--color-text-dim)] delay-75 duration-200 motion-reduce:animate-none"
        >
          {subtext}
        </p>
      )}
    </div>
  );
};

// The starter cards, two columns from a medium container up; a narrow one
// shows the first two suggestions and the first two agents. First the
// runtime's suggestions (AuiConfig `Suggestions`), each filling the
// composer; isSkill tells a skill's card from an install's quick start by
// its prompt. Then one card per agent a chat can run as: picking it fills
// nothing and calls onPickAgent.
export const ThreadSuggestions: FC<{
  onPick?: () => void;
  isSkill?: (prompt: string) => boolean;
  agents?: readonly AgentIdentity[];
  onPickAgent?: (name: string) => void;
}> = ({ onPick, isSkill, agents = [], onPickAgent }) => {
  return (
    <div
      data-testid="starter-suggestions"
      className="aui-thread-welcome-suggestions grid w-full gap-2 empty:hidden @md:grid-cols-2"
    >
      <ThreadPrimitive.Suggestions>
        {() => <ThreadSuggestionItem onPick={onPick} isSkill={isSkill} />}
      </ThreadPrimitive.Suggestions>
      {agents.map((agent) => (
        <AgentStarterCard
          key={agent.name}
          agent={agent}
          onPick={() => {
            onPickAgent?.(agent.name);
            onPick?.();
          }}
        />
      ))}
    </div>
  );
};

const STARTER_CARD_CLASS =
  "aui-thread-welcome-suggestion-display fade-in slide-in-from-bottom-2 animate-in fill-mode-both duration-200 motion-reduce:animate-none";
// A narrow container keeps the first two of each kind (the suggestions come
// first in the grid, so a plain nth-child counts them).
const NARROW_SUGGESTION_CLASS = "nth-[n+3]:hidden @md:nth-[n+3]:block";
const NARROW_AGENT_CLASS =
  "[&:nth-child(n+3_of_[data-starter-agent])]:hidden @md:[&:nth-child(n+3_of_[data-starter-agent])]:block";
const STARTER_BUTTON_CLASS =
  "aui-thread-welcome-suggestion h-auto w-full flex-col items-start justify-start gap-1 rounded-xl border bg-[var(--color-background)] px-4 py-3 text-start text-sm whitespace-normal hover:bg-[var(--color-surface-2)]";

const ThreadSuggestionItem: FC<{
  onPick?: () => void;
  isSkill?: (prompt: string) => boolean;
}> = ({ onPick, isSkill }) => {
  const prompt = useAuiState((s) => s.suggestion.prompt);
  return (
    <div className={cn(STARTER_CARD_CLASS, NARROW_SUGGESTION_CLASS)}>
      <SuggestionPrimitive.Trigger asChild onClick={onPick}>
        <Button
          variant="ghost"
          className={cn(STARTER_BUTTON_CLASS, "border-[var(--color-border)]")}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            {isSkill?.(prompt) && (
              <SparklesIcon
                role="img"
                aria-label={t("starterSkillLabel")}
                data-starter-kind="skill"
                className="size-3.5 shrink-0 text-[var(--color-text-dim)]"
              />
            )}
            <SuggestionPrimitive.Title
              dir="auto"
              className="aui-thread-welcome-suggestion-text-1 min-w-0 font-medium text-[var(--color-text)]"
            />
          </span>
          <SuggestionPrimitive.Description
            dir="auto"
            className="aui-thread-welcome-suggestion-text-2 line-clamp-2 font-normal text-[var(--color-text-dim)] empty:hidden"
          />
        </Button>
      </SuggestionPrimitive.Trigger>
    </div>
  );
};

// An agent's card: the same card with the agent's avatar and a border in its
// colour. It is no suggestion: it picks the agent the new chat runs as.
const AgentStarterCard: FC<{ agent: AgentIdentity; onPick: () => void }> = ({
  agent,
  onPick,
}) => {
  return (
    <div
      data-starter-agent={agent.name}
      data-agent-color={agent.color}
      style={agentColorStyle(agent.color)}
      className={cn(STARTER_CARD_CLASS, NARROW_AGENT_CLASS)}
    >
      <Button
        variant="ghost"
        onClick={onPick}
        className={cn(
          STARTER_BUTTON_CLASS,
          "border-[color-mix(in_srgb,var(--agent)_28%,var(--color-border))]",
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <AgentAvatar
            agent={agent}
            size="sm"
            label={t("starterAgentLabel")}
            data-starter-kind="agent"
          />
          <bdi
            dir="ltr"
            className="aui-thread-welcome-suggestion-text-1 min-w-0 truncate font-medium text-[var(--color-text)]"
          >
            {agent.name}
          </bdi>
        </span>
        {agent.description && (
          <span
            dir="auto"
            className="aui-thread-welcome-suggestion-text-2 line-clamp-2 font-normal text-[var(--color-text-dim)]"
          >
            {agent.description}
          </span>
        )}
      </Button>
    </div>
  );
};

const Composer: FC<{ chatId: string }> = ({ chatId }) => {
  const aui = useAui();
  const text = useAuiState((s) =>
    s.composer.isEditing ? s.composer.text : "",
  );
  useEffect(() => {
    aui.composer.setText(readChatDraft(chatId));
    return () => saveChatDraft(chatId, aui.composer.getState().text);
  }, [aui, chatId]);
  useEffect(() => {
    saveChatDraft(chatId, aui.composer.getState().text);
  }, [aui, chatId, text]);
  const registerInsert = useRegisterComposerInsert();
  const attachments = useComposerAttachmentsContext();
  const upload = useUploadAndAttach((...items) => attachments?.add(...items));
  const sendBlocked = useSendBlocked();
  const navigate = useNavigate();
  const actor = useCurrentChatActor();

  return (
    <ComposerPrimitive.Root className="relative flex w-full flex-col">
      {!actor.canAct && (
        <p
          role="status"
          data-testid="chat-viewer-notice"
          className="mb-2 px-2 text-sm text-amber-600"
        >
          {ownerOnlySendReason(actor.ownerName)}
        </p>
      )}
      <ComposerPlanNotice />
      <div className={COMPOSER_SHELL_CLASS}>
        {}
        <MentionInput
          value={text}
          onChange={(t) => aui.composer.setText(t)}
          onSubmit={() => {
            if (!actor.canAct) return;
            if (sendBlocked) {
              navigate("/billing");
              return;
            }
            aui.composer.send();
          }}
          registerInsert={registerInsert ?? undefined}
          onPasteFiles={(files) =>
            upload.mutate(filesToUploads(namePastedFiles(files), ""))
          }
          placeholder={actor.canAct ? t("composerPlaceholder") : t("readOnly")}
          className={COMPOSER_INPUT_CLASS}
          autoFocus
          disabled={!actor.canAct}
        />
        <ComposerAction />
      </div>
      {upload.conflictDialog}
    </ComposerPrimitive.Root>
  );
};

const SEND_BLOCKED_TOOLTIP: Record<SendBlockReason, MessageKey> = {
  billing: "chatSendBlockedBilling",
  credit: "chatSendBlockedCredit",
  paused: "chatSendBlockedPaused",
};

function sendTooltip(reason: SendBlockReason | null): string {
  return t(reason === null ? "sendMessage" : SEND_BLOCKED_TOOLTIP[reason]);
}

const ComposerSendButton: FC = () => {
  const aui = useAui();
  const canSend = useAuiState((s) => s.composer.canSend);
  const isRunning = useAuiState((s) => s.thread.isRunning);
  const blockReason = useSendBlockReason();
  const sendBlocked = blockReason !== null;
  const navigate = useNavigate();
  const actor = useCurrentChatActor();
  const disabled = isRunning || !canSend || !actor.canAct;
  return (
    <TooltipIconButton
      tooltip={actor.canAct ? sendTooltip(blockReason) : t("chatOwnerOnlySend")}
      side="bottom"
      type="button"
      variant="default"
      size="icon"
      className={`${COMPOSER_SEND_CLASS} disabled:opacity-100`}
      aria-label={t("sendMessage")}
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        if (sendBlocked) {
          navigate("/billing");
          return;
        }
        aui.composer.send();
      }}
    >
      <ArrowUpIcon className="size-4" />
    </TooltipIconButton>
  );
};

const ComposerAction: FC = () => {
  const actor = useCurrentChatActor();
  const isMobile = useIsMobile();
  return (
    <div className={COMPOSER_ACTIONS_CLASS}>
      {}
      <ComposerLeftActions
        attach={<ComposerAttachAui />}
        connectors={<ComposerConnectorsButton />}
        voice={isMobile ? <ComposerVoiceButton /> : undefined}
      />
      <ComposerSessionOptsButton />
      <ComposerPlanToggle />
      <div className={COMPOSER_END_ACTIONS_CLASS}>
        {!isMobile && <ComposerVoiceButton />}
        <AuiIf condition={(s) => !s.thread.isRunning}>
          <ComposerSendButton />
        </AuiIf>
        {actor.canAct && (
          <AuiIf condition={(s) => s.thread.isRunning}>
            <ComposerPrimitive.Cancel asChild>
              <Button
                type="button"
                variant="default"
                size="icon"
                className="size-9 rounded-full"
                aria-label={t("stopGenerating")}
              >
                <SquareIcon className="size-3.5 fill-current" />
              </Button>
            </ComposerPrimitive.Cancel>
          </AuiIf>
        )}
      </div>
    </div>
  );
};

const MessageError: FC = () => {
  return (
    <MessagePrimitive.Error>
      <ErrorPrimitive.Root className="mt-2 rounded-md border border-destructive bg-destructive/10 p-3 text-destructive text-sm">
        <ErrorPrimitive.Message className="line-clamp-2" />
      </ErrorPrimitive.Root>
    </MessagePrimitive.Error>
  );
};

const AssistantMessage: FC = () => {
  const content = useAuiState((s) => s.message?.content ?? []);
  const summary = ui().activity === "summary";
  const isStreaming = useAuiState(
    (s) =>
      (s.message as { status?: { type?: string } } | undefined)?.status
        ?.type === "running",
  );
  const showTime = useMemo(() => partsHaveVisibleContent(content), [content]);
  const dir = useMemo(
    () => messageDirFromParts(content.filter((p) => p.type !== "reasoning")),
    [content],
  );
  const custom = useAuiState(
    (s) =>
      s.message?.metadata?.custom as
        | { turnStartedAt?: string; lastSentAt?: string }
        | undefined,
  );
  const tailIsActivity =
    content.length > 0 && isActivityPart(content, content.length - 1);
  const waitingOnPerson = awaitingUserAnswer(content);
  // The person holds the browser: the agent waits on them, so no clock runs.
  const browserHeld = useContext(CoBrowseChatContext).inControl;
  // The run at the tail of a running reply is the live one; a run that answer
  // text has followed folds into its one line.
  const activityRunning = isStreaming && tailIsActivity && !waitingOnPerson;
  const steps = useMemo(() => turnStepsFromParts(content), [content]);
  const durationMs =
    !isStreaming && steps.length > 0
      ? turnDurationMs(custom?.turnStartedAt, custom?.lastSentAt)
      : null;
  const agent = useCurrentChatAgent();

  return (
    <MessagePrimitive.Root
      data-role="assistant"
      className="fade-in slide-in-from-bottom-1 relative flex animate-in gap-2 duration-150"
    >
      {agent ? (
        <AgentAvatar agent={agent} size="xs" className="mt-1" />
      ) : (
        <BrandMark size={16} className="mt-1 rounded-sm opacity-70" />
      )}
      <div className="min-w-0 flex-1">
        <div
          dir={dir}
          className="wrap-break-word text-foreground text-lead leading-[1.75] rtl:text-lead-rtl"
        >
          {}
          <MessagePrimitive.GroupedParts groupBy={groupActivityParts}>
            {({ part }) => {
              // Thinking and tool steps are grouped into runs drawn as
              // Claude Code's step rows; only parts outside a run (text, a
              // pending approval, a question) render here.
              switch (part.type) {
                case TURN_ACTIVITY_GROUP:
                  return (
                    <ActivityRun
                      indices={part.indices}
                      live={activityRunning}
                      turnRunning={isStreaming}
                      summary={summary}
                    />
                  );
                case "text":
                  return <MarkdownText />;
                case "tool-call":
                  if (part.approval) {
                    return (
                      <ToolApprovalPrompt
                        toolName={part.toolName}
                        args={part.args as Record<string, unknown>}
                        approval={part.approval}
                        respondToApproval={part.respondToApproval}
                      />
                    );
                  }
                  return part.toolUI ?? null;
                default:
                  return null;
              }
            }}
          </MessagePrimitive.GroupedParts>
          {isStreaming && !waitingOnPerson && (
            <TurnStatusLine
              label={
                browserHeld
                  ? t("chatActivityWaitingForYou")
                  : statusLabel(content, steps, summary)
              }
              startedAt={custom?.turnStartedAt}
              todos={summary ? null : latestTodos(steps)}
              waiting={browserHeld}
            />
          )}
          <MessageImages />
          {!isStreaming && <MessageFileCards />}
          <MessageError />
        </div>
        {/* Time and actions belong to a finished reply. */}
        <div className="flex min-h-5 items-center gap-2">
          {durationMs !== null && <WorkedFor durationMs={durationMs} />}
          {showTime && !isStreaming && <AssistantMessageTime dir={dir} />}
          {!isStreaming && (
            <AuiIf condition={(s) => s.message.isLast}>
              <AssistantActionBar />
            </AuiIf>
          )}
        </div>
        {!isStreaming && (
          <AuiIf condition={(s) => s.message.isLast && !s.thread.isRunning}>
            <Suspense fallback={null}>
              <FeedbackRow />
            </Suspense>
          </AuiIf>
        )}
      </div>
    </MessagePrimitive.Root>
  );
};

// What the live line says: the step of the plan in progress, else whether
// the agent is thinking or working. Summary installs name nothing.
function statusLabel(
  content: readonly { type: string }[],
  steps: ReturnType<typeof turnStepsFromParts>,
  summary: boolean,
): string {
  if (summary) return t("chatProgressWorking");
  const current = latestTodos(steps)?.find((x) => x.status === "in_progress");
  if (current) return `${current.activeForm.replace(/(…|\.{3})$/, "")}…`;
  return content.at(-1)?.type === "reasoning"
    ? t("chatProgressThinking")
    : t("chatProgressWorking");
}

const ActivityRun: FC<{
  indices: readonly number[];
  live: boolean;
  turnRunning: boolean;
  summary: boolean;
}> = ({ indices, live, turnRunning, summary }) => {
  const content = useAuiState((s) => s.message?.content ?? []);
  const steps = turnStepsFromParts(content, indices);
  const isLastRun = isLastActivityRun(content, indices);
  return (
    <StepRun
      steps={steps}
      live={live && isLastRun}
      turnRunning={turnRunning}
      summary={summary}
    />
  );
};

const groupActivityParts = (part: {
  type: string;
}): [typeof TURN_ACTIVITY_GROUP] | null =>
  partIsActivity(part) ? [TURN_ACTIVITY_GROUP] : null;

const MARKDOWN_IMAGE = /!\[[^\]]*\]\(\s*<?([^)\s>]+)/g;

// Images the agent made show under the reply as one gallery, except those the
// answer already embeds in its text; every other file it wrote is a file card.
const MessageImages: FC = () => {
  const content = useAuiState((s) => s.message?.content ?? []);
  const images = useMemo(() => {
    const embedded = new Set<string>();
    for (const part of content) {
      if (part.type !== "text") continue;
      for (const m of part.text.matchAll(MARKDOWN_IMAGE)) {
        const path = workspaceImagePath(m[1]);
        if (path) embedded.add(path);
      }
    }
    return fileOpsFromParts(content).filter(
      (op) => isImagePath(op.name) && !embedded.has(op.path),
    );
  }, [content]);
  if (images.length === 0) return null;
  return <ImageGallery images={images} />;
};

const AssistantActionBar: FC = () => {
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      className="flex gap-0.5 text-muted-foreground [&_button]:size-6 [&_svg]:size-3.5"
    >
      <ActionBarPrimitive.Copy asChild>
        <TooltipIconButton tooltip={t("copy")}>
          <AuiIf condition={(s) => s.message.isCopied}>
            <CheckIcon />
          </AuiIf>
          <AuiIf condition={(s) => !s.message.isCopied}>
            <CopyIcon />
          </AuiIf>
        </TooltipIconButton>
      </ActionBarPrimitive.Copy>
    </ActionBarPrimitive.Root>
  );
};

export const UserMessageTime: FC = () => {
  const sentAt = useAuiState(
    (s) =>
      (s.message.metadata?.custom as { sentAt?: string } | undefined)?.sentAt,
  );
  if (!sentAt) return null;
  return (
    <time
      dateTime={sentAt}
      dir="auto"
      data-testid="user-message-time"
      className="pointer-events-none absolute end-1 top-full text-caption leading-none whitespace-nowrap text-[var(--color-text-dim)] opacity-0 transition-opacity group-hover/user:opacity-100 group-focus-within/user:opacity-100"
    >
      {formatSentAt(sentAt)}
    </time>
  );
};

const UserMessage: FC = () => {
  const content = useAuiState((s) => s.message?.content ?? []);
  const dir = useMemo(() => messageDirFromParts(content), [content]);
  return (
    <MessagePrimitive.Root
      className="fade-in slide-in-from-bottom-1 flex animate-in justify-end duration-150"
      data-role="user"
    >
      {/* The bubble keeps the page's side and tail whatever its language;
          only the text inside takes the message's own direction. The time
          takes no room: it shows under the bubble on hover or on a tap (the
          bubble takes focus), and screen readers always read it. */}
      <div
        tabIndex={-1}
        className="group/user relative max-w-[85%] rounded-xl rounded-ee-sm bg-[var(--color-user-bubble)] px-3 py-1.5 text-foreground outline-none"
      >
        <div
          dir={dir}
          className="wrap-break-word text-lead leading-[1.75] rtl:text-lead-rtl rtl:leading-[1.85]"
        >
          <MessagePrimitive.Parts>
            {({ part }) => {
              if (part.type === "text")
                return <UserMessageText text={part.text} />;
              return null;
            }}
          </MessagePrimitive.Parts>
        </div>
        <UserMessageTime />
      </div>
    </MessagePrimitive.Root>
  );
};
