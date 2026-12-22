import { useEffect, useMemo, useRef, useState } from "react";
import {
  AssistantRuntimeProvider,
  AuiConfig,
  AuiIf,
  Suggestions,
  useAui,
  useAuiState,
  useExternalStoreRuntime,
  type ThreadMessageLike,
} from "@assistant-ui/react";
import { ArrowUpIcon } from "lucide-react";
import { useDrop } from "react-dnd";

import { useQuery } from "@tanstack/react-query";

import { t } from "@/i18n";
import { api } from "@/lib/api";
import type { Visibility } from "@/types";
import { content } from "@/lib/runtimeConfig";
import { useIsMobile } from "@/lib/useIsMobile";
import { useShake } from "@/hooks/useShake";
import { basenameOf, subscribeAttachmentInsert } from "@/lib/chatInsert";
import { readLandingDraft, saveLandingDraft } from "@/lib/composerDrafts";
import {
  MentionInput,
  type MentionRef,
} from "@/components/assistant-ui/MentionInput";
import {
  ThreadSuggestions,
  ThreadWelcome,
} from "@/components/assistant-ui/thread";
import { ComposerAgentToken } from "@/components/agent/ComposerAgentToken";
import type { AgentIdentity } from "@/lib/agentIdentity";
import {
  COMPOSER_ACTIONS_CLASS,
  COMPOSER_END_ACTIONS_CLASS,
  COMPOSER_INPUT_CLASS,
  COMPOSER_SEND_CLASS,
  COMPOSER_SHELL_CLASS,
} from "@/components/ui/composerShell";

import {
  collectDroppedFiles,
  filesToUploads,
  namePastedFiles,
} from "@/lib/upload";
import { hasNativeFiles } from "./explorerTree";
import { ComposerAttach } from "./ComposerAttach";
import { useUploadAndAttach } from "./useUploadAndAttach";
import { ComposerLeftActions } from "./ComposerLeftActions";
import { ConnectorsMenu } from "./ConnectorsMenu";
import { ChatVisibilityMenu } from "./ChatVisibilityMenu";
import { IntelligenceMenu, type Intelligence } from "./IntelligenceMenu";
import { VoiceMicButton } from "./ComposerVoiceButton";
import {
  ARBORIST_NODE_TYPE,
  arbIdToPath,
  type ArboristDragItem,
} from "./dndTypes";
import { ProviderEditBar } from "./providerEdit/ProviderEditBar";
import { useStarterSuggestions } from "./useStarterSuggestions";

const NO_MESSAGES: readonly ThreadMessageLike[] = [];
const passMessageThrough = (m: ThreadMessageLike) => m;

export interface ComposerSubmitOptions {
  intelligence: Intelligence;
  model: string;
  memoryEnabled: boolean;
  visibility: Visibility;
  /** The agent role the new chat runs as; null: the default assistant. */
  agent: string | null;
}

interface EmptyChatStateProps {
  onSubmit: (text: string, opts: ComposerSubmitOptions) => void;
  requireAuth: () => boolean;
  /** True once the workspace may be listed: the starter cards read it. */
  filesReady: boolean;
  shakeSignal?: number;
  /** Shown under the composer, e.g. a chat that could not be started. */
  notice?: string | null;
}

// The new chat is assistant-ui's empty thread: a runtime with no messages
// holds the composer text and the starter suggestions, so the cards are
// ThreadPrimitive.Suggestions (assistant-ui's empty-state pattern). The
// landing's own form sends, creating the chat; onNew is never reached.
// Picking an agent's card makes the chat being started run as that agent:
// the suggestions become the agent's own starters until its token is removed.
export function EmptyChatState({ filesReady, ...props }: EmptyChatStateProps) {
  const runtime = useExternalStoreRuntime({
    messages: NO_MESSAGES,
    convertMessage: passMessageThrough,
    onNew: async () => {},
  });
  const [agentName, setAgentName] = useState<string | null>(
    () => readLandingDraft()?.agent ?? null,
  );
  const starters = useStarterSuggestions(filesReady, agentName);
  // A pick restored from the draft whose role has since been deleted or
  // emptied is dropped; the text stays.
  if (starters.pickedGone) setAgentName(null);
  const config = useMemo(
    () => AuiConfig({ suggestions: Suggestions(starters.suggestions) }),
    [starters.suggestions],
  );
  return (
    <AssistantRuntimeProvider runtime={runtime} config={config}>
      <NewChatLanding
        {...props}
        agent={starters.picked}
        onAgentChange={setAgentName}
        isSkillStarter={starters.isSkill}
        startableAgents={starters.agents}
      />
    </AssistantRuntimeProvider>
  );
}

function NewChatLanding({
  onSubmit,
  requireAuth,
  shakeSignal = 0,
  notice = null,
  agent,
  onAgentChange,
  isSkillStarter,
  startableAgents,
}: Omit<EmptyChatStateProps, "filesReady"> & {
  agent: AgentIdentity | null;
  onAgentChange: (name: string | null) => void;
  isSkillStarter: (prompt: string) => boolean;
  startableAgents: readonly AgentIdentity[];
}) {
  const aui = useAui();
  const input = useAuiState((s) => s.composer.text);
  const setInput = (text: string) => aui.composer.setText(text);
  // The unsent draft comes back on mount.
  useEffect(() => {
    aui.composer.setText(readLandingDraft()?.text ?? "");
  }, [aui]);
  const [opensWithText] = useState(() => Boolean(readLandingDraft()?.text));
  const isMobile = useIsMobile();
  // A provider admin's in-place edit changes the brand under this page:
  // re-read content() after it.
  const [, setBrandEpoch] = useState(0);
  const onBrandChanged = () => setBrandEpoch((n) => n + 1);
  const c = content();
  const shakeRef = useShake<HTMLDivElement>(shakeSignal);
  const insertRef = useRef<((item: MentionRef) => void) | null>(null);
  const insertRefItem = (item: MentionRef) => insertRef.current?.(item);

  const pasteUpload = useUploadAndAttach((...items) =>
    items.forEach(insertRefItem),
  );
  const onPasteFiles = (files: File[]) => {
    if (!requireAuth()) return;
    pasteUpload.mutate(filesToUploads(namePastedFiles(files), ""));
  };

  const [nativeOver, setNativeOver] = useState(false);
  const nativeDropProps = {
    onDragOver: (e: React.DragEvent) => {
      if (hasNativeFiles(e)) {
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        if (!nativeOver) setNativeOver(true);
      }
    },
    onDragEnter: (e: React.DragEvent) => {
      if (hasNativeFiles(e)) setNativeOver(true);
    },
    onDragLeave: (e: React.DragEvent) => {
      const next = e.relatedTarget as Node | null;
      if (!next || !e.currentTarget.contains(next)) setNativeOver(false);
    },
    onDrop: async (e: React.DragEvent) => {
      if (!hasNativeFiles(e)) return;
      e.preventDefault();
      setNativeOver(false);
      if (!requireAuth()) return;
      const dropped = await collectDroppedFiles(e.dataTransfer);
      if (dropped.length) pasteUpload.mutate(filesToUploads(dropped, ""));
    },
  };

  useEffect(
    () =>
      subscribeAttachmentInsert((item) =>
        insertRefItem({
          path: item.path,
          name: item.name,
          isDir: item.isDir,
        }),
      ),
    [],
  );

  const [intelligence, setIntelligence] = useState<Intelligence>(() => {
    const v = localStorage.getItem("composer.intelligence");
    return v === "extended" ? "extended" : "standard";
  });
  const [model, setModel] = useState<string>(() => {
    return localStorage.getItem("composer.model") ?? "";
  });
  const [memoryEnabled, setMemoryEnabled] = useState<boolean>(() => {
    return localStorage.getItem("composer.memoryEnabled") !== "false";
  });
  const [visibility, setVisibility] = useState<Visibility>(
    () => readLandingDraft()?.visibility ?? "team",
  );
  const agentName = agent?.name ?? null;
  useEffect(() => {
    saveLandingDraft(
      input || visibility !== "team" || agentName !== null
        ? { text: input, visibility, agent: agentName }
        : null,
    );
  }, [input, visibility, agentName]);
  const { data: models = [] } = useQuery({
    queryKey: ["chat-models"],
    queryFn: api.listModels,
    staleTime: 5 * 60 * 1000,
  });
  const firstModel = models[0];
  if (firstModel && !models.some((m) => m.id === model)) {
    setModel(firstModel.id);
  }
  const setIntelligencePersisted = (next: Intelligence) => {
    setIntelligence(next);
    localStorage.setItem("composer.intelligence", next);
  };
  const setModelPersisted = (next: string) => {
    setModel(next);
    localStorage.setItem("composer.model", next);
  };
  const setMemoryEnabledPersisted = (next: boolean) => {
    setMemoryEnabled(next);
    localStorage.setItem("composer.memoryEnabled", String(next));
  };

  const [dictateChatId] = useState<string>(() => crypto.randomUUID());

  const rootRef = useRef<HTMLDivElement | null>(null);
  const focusComposer = () =>
    (
      rootRef.current?.querySelector(
        "[data-mention-input]",
      ) as HTMLElement | null
    )?.focus();
  const welcome = (
    <AuiIf condition={(s) => s.thread.isEmpty}>
      {agent ? (
        <ThreadWelcome
          agent={agent}
          greeting={agent.greeting ?? t("starterGreeting")}
        />
      ) : (
        <ThreadWelcome
          greeting={c.emptyChatHeading || t("starterGreeting")}
          subtext={c.emptyChatSubtext}
        />
      )}
    </AuiIf>
  );
  const suggestions = (
    <AuiIf condition={(s) => s.thread.isEmpty}>
      <ThreadSuggestions
        onPick={focusComposer}
        isSkill={isSkillStarter}
        agents={startableAgents}
        onPickAgent={onAgentChange}
      />
    </AuiIf>
  );
  // Inside the composer, above its text: the agent the chat will run as.
  const agentToken = agent && (
    <div className="px-1 pt-1.5">
      <ComposerAgentToken
        agent={agent}
        onRemove={() => {
          onAgentChange(null);
          focusComposer();
        }}
      />
    </div>
  );

  const submit = () => {
    if (!input.trim()) return;
    // Before onSubmit, which may leave for a sign-in that keeps the draft:
    // a text being sent is no longer one.
    saveLandingDraft(null);
    onSubmit(input, {
      intelligence,
      model,
      memoryEnabled,
      visibility,
      agent: agentName,
    });
    setInput("");
    setVisibility("team");
    onAgentChange(null);
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit();
  };

  const onVoiceTranscript = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const prev = aui.composer.getState().text;
    const sep = prev && !prev.endsWith(" ") ? " " : "";
    setInput(`${prev}${sep}${trimmed} `);
  };

  const [{ isOver, canDrop }, dropRef] = useDrop<
    ArboristDragItem,
    void,
    { isOver: boolean; canDrop: boolean }
  >(
    () => ({
      accept: ARBORIST_NODE_TYPE,
      drop: (item) => {
        for (const id of item.dragIds) {
          const parsed = arbIdToPath(id);
          if (!parsed) continue;
          insertRefItem({
            path: parsed.path,
            name: basenameOf(parsed.path),
            isDir: parsed.isDir,
          });
        }
      },
      collect: (monitor) => ({
        isOver: monitor.isOver(),
        canDrop: monitor.canDrop(),
      }),
    }),
    [],
  );
  const showDropOverlay = isOver && canDrop;

  if (isMobile) {
    return (
      <div
        ref={(el) => {
          rootRef.current = el;
          dropRef(el);
        }}
        data-testid="empty-chat-mobile"
        className="ui-landing-glow @container relative flex h-full flex-col px-4 pt-6 pb-3"
        {...nativeDropProps}
      >
        {(showDropOverlay || nativeOver) && (
          <div className="pointer-events-none absolute inset-4 z-10 flex items-center justify-center rounded-xl border-2 border-dashed border-[var(--color-accent)] bg-[var(--color-accent)]/5">
            <span className="rounded-md bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-accent)]">
              {nativeOver ? t("chatDropUploadAttach") : t("chatDropAttach")}
            </span>
          </div>
        )}
        <div className="ui-enter flex flex-1 flex-col items-center justify-center gap-2 pb-6">
          {welcome}
          <ProviderEditBar onBrandChanged={onBrandChanged} />
        </div>
        <div className="mb-3">{suggestions}</div>
        <div className="shrink-0">
          <form onSubmit={handleSubmit} className="w-full shrink-0">
            {}
            <div
              ref={shakeRef}
              role="presentation"
              className={COMPOSER_SHELL_CLASS}
              onMouseDown={(e) => {
                const target = e.target as HTMLElement;
                if (
                  !target.closest("[data-mention-input]") &&
                  !target.closest("button")
                ) {
                  e.preventDefault();
                  (
                    e.currentTarget.querySelector(
                      "[data-mention-input]",
                    ) as HTMLElement | null
                  )?.focus();
                }
              }}
            >
              {agentToken}
              <MentionInput
                value={input}
                onChange={setInput}
                onSubmit={submit}
                registerInsert={(fn) => (insertRef.current = fn)}
                onPasteFiles={onPasteFiles}
                placeholder={t("composerPlaceholder")}
                className={COMPOSER_INPUT_CLASS}
                autoFocus={opensWithText}
              />
              <div className={COMPOSER_ACTIONS_CLASS}>
                <ComposerLeftActions
                  attach={
                    <ComposerAttach
                      onAttach={(...items) => items.forEach(insertRefItem)}
                      requireAuth={requireAuth}
                    />
                  }
                  connectors={<ConnectorsMenu />}
                  voice={
                    <VoiceMicButton
                      chatId={dictateChatId}
                      onTranscript={onVoiceTranscript}
                      requireAuth={requireAuth}
                    />
                  }
                />
                <div className={COMPOSER_END_ACTIONS_CLASS}>
                  <ChatVisibilityMenu
                    visibility={visibility}
                    onVisibilityChange={setVisibility}
                  />
                  <IntelligenceMenu
                    intelligence={intelligence}
                    onIntelligenceChange={setIntelligencePersisted}
                    model={model}
                    onModelChange={setModelPersisted}
                    memoryEnabled={memoryEnabled}
                    onMemoryChange={setMemoryEnabledPersisted}
                  />
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    className={COMPOSER_SEND_CLASS}
                    title={t("chatSend")}
                  >
                    <ArrowUpIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </form>
          {notice && (
            <p
              role="alert"
              className="text-caption mt-2 text-center text-[var(--color-negative)]"
            >
              {notice}
            </p>
          )}
        </div>
        {pasteUpload.conflictDialog}
      </div>
    );
  }

  return (
    <div
      ref={(el) => {
        rootRef.current = el;
        dropRef(el);
      }}
      className="ui-landing-glow @container relative flex h-full flex-col items-center justify-center overflow-auto px-6 pt-10 pb-28"
      {...nativeDropProps}
    >
      {(showDropOverlay || nativeOver) && (
        <div className="pointer-events-none absolute inset-4 z-10 flex items-center justify-center rounded-xl border-2 border-dashed border-[var(--color-accent)] bg-[var(--color-accent)]/5">
          <span className="rounded-md bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-accent)]">
            {nativeOver ? t("chatDropUploadAttach") : t("chatDropAttach")}
          </span>
        </div>
      )}
      <div className="ui-enter flex w-full max-w-[768px] flex-col items-center">
        <div className="mb-8">{welcome}</div>
        <div className="mb-6">
          <ProviderEditBar onBrandChanged={onBrandChanged} />
        </div>

        <form onSubmit={handleSubmit} className="w-full shrink-0">
          <div ref={shakeRef} className={COMPOSER_SHELL_CLASS}>
            {agentToken}
            <MentionInput
              value={input}
              onChange={setInput}
              onSubmit={submit}
              registerInsert={(fn) => (insertRef.current = fn)}
              onPasteFiles={onPasteFiles}
              placeholder={t("composerPlaceholder")}
              className={`${COMPOSER_INPUT_CLASS} min-h-[76px]`}
              autoFocus
            />
            <div className={COMPOSER_ACTIONS_CLASS}>
              <ComposerLeftActions
                attach={
                  <ComposerAttach
                    onAttach={(...items) => items.forEach(insertRefItem)}
                    requireAuth={requireAuth}
                  />
                }
                connectors={<ConnectorsMenu />}
              />
              <div className={COMPOSER_END_ACTIONS_CLASS}>
                <ChatVisibilityMenu
                  visibility={visibility}
                  onVisibilityChange={setVisibility}
                />
                <IntelligenceMenu
                  intelligence={intelligence}
                  onIntelligenceChange={setIntelligencePersisted}
                  model={model}
                  onModelChange={setModelPersisted}
                  memoryEnabled={memoryEnabled}
                  onMemoryChange={setMemoryEnabledPersisted}
                />
                <VoiceMicButton
                  chatId={dictateChatId}
                  onTranscript={onVoiceTranscript}
                  requireAuth={requireAuth}
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className={COMPOSER_SEND_CLASS}
                  title={t("chatSend")}
                >
                  <ArrowUpIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </form>

        <div className="mt-5 w-full">{suggestions}</div>
      </div>
      {pasteUpload.conflictDialog}
    </div>
  );
}
