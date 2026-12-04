import { useEffect, useRef, useState, type ReactNode } from "react";
import { useDrop } from "react-dnd";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

import { useAgentSession } from "@/hooks/useAgentSession";
import {
  ChatActorContext,
  useChatActor,
  useCurrentChatActor,
} from "@/hooks/useChatActor";
import { ChatAgentContext, useChatAgent } from "@/hooks/useChatAgent";
import { useChatState } from "@/hooks/useChatState";
import { t } from "@/i18n";
import {
  isServicePaused,
  useCachedCredit,
} from "@/components/credit/useCredit";
import ChatDeletedPanel from "@/components/ChatDeletedPanel";
import ChatEndedPanel from "@/components/ChatEndedPanel";
import ChatNotFoundPanel from "@/components/ChatNotFoundPanel";
import NoAccessPanel from "@/components/NoAccessPanel";
import { Thread } from "@/components/assistant-ui/thread";
import { ConnectionState } from "@/components/assistant-ui/elements/connection-state";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useWarmingStalled } from "@/lib/workspaceStart";
import { RuntimeProvider } from "@/runtime/RuntimeProvider";
import { FileMentionProvider } from "@/lib/fileMentionContext";
import { basenameOf, subscribeAttachmentInsert } from "@/lib/chatInsert";
import { logger } from "@/lib/log";
import {
  ComposerAttachmentsProvider,
  useComposerAttachmentsContext,
} from "@/lib/composerAttachmentsContext";

import { ChatHeader } from "./ChatHeader";
import { useConnectionPhase } from "./connectionPhase";
import { ComposerContextBar } from "./ComposerContextBar";
import { ContextStatusContext } from "./contextStatus";
import { VoiceChatIdProvider } from "./ComposerVoiceButton";
import { SessionOptsProvider } from "./ComposerSessionOpts";
import {
  ARBORIST_NODE_TYPE,
  arbIdToPath,
  type ArboristDragItem,
} from "./dndTypes";
import { hasNativeFiles } from "./explorerTree";
import { writeNav } from "./navParams";
import { useUploadAndAttach } from "./useUploadAndAttach";
import { collectDroppedFiles, filesToUploads } from "@/lib/upload";

// The send refusal of a team out of credit (dispatcher and workspace pod).
const CREDIT_REQUIRED_CODE = "credit_required";

const CONNECTION_PILL_CLASS =
  "rounded-full bg-[var(--color-surface)]/80 px-2 py-1 font-mono text-caption text-amber-600 backdrop-blur";

interface Props {
  chatId: string;
  initialMessage?: string | null;
  onInitialMessageSent?: () => void;
  /** The shell's controls before the title (the phone's menu, the mark). */
  headerStart?: ReactNode;
  /** The chat's own controls after the title (log, browser, hide). */
  headerAction?: ReactNode;
  /** The shell's controls at the row's end (theme, account). */
  headerEnd?: ReactNode;
}

export default function ChatPane({
  chatId,
  initialMessage,
  onInitialMessageSent,
  headerStart,
  headerAction,
  headerEnd,
}: Props) {
  const chatState = useChatState(chatId);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionChatId = chatState.state === "ready" ? chatId : null;
  const session = useAgentSession(sessionChatId);
  const credit = useCachedCredit();
  // The pod's send refusal names the team's credit; when the koral's owner
  // balance is what is empty, say that instead (no member can top it up).
  const notice =
    session.noticeCode === CREDIT_REQUIRED_CODE && isServicePaused(credit.data)
      ? t("chatSendBlockedPaused")
      : session.notice;
  const actor = useChatActor(chatId);
  const agent = useChatAgent(chatId);
  const sentRef = useRef(false);
  const [firstMessage, setFirstMessage] = useState<{
    chatId: string;
    text: string;
  } | null>(null);
  if (
    initialMessage &&
    (firstMessage?.chatId !== chatId || firstMessage.text !== initialMessage)
  ) {
    setFirstMessage({ chatId, text: initialMessage });
  }
  const pendingMessage =
    firstMessage?.chatId === chatId ? firstMessage.text : null;

  useEffect(() => {
    sentRef.current = false;
  }, [chatId]);

  useEffect(() => {
    if (
      initialMessage &&
      !sentRef.current &&
      session.connection.state === "open" &&
      session.session !== null &&
      session.sendMessage(initialMessage)
    ) {
      sentRef.current = true;
      onInitialMessageSent?.();
    }
  }, [
    initialMessage,
    session.connection.state,
    session.session,
    session,
    onInitialMessageSent,
  ]);

  const isDeleted =
    chatState.state === "deleted" || session.connection.state === "deleted";
  const isNotFound =
    !isDeleted &&
    (chatState.state === "not_found" ||
      session.connection.state === "not_found");
  const endCause =
    session.connection.state === "ended" ? session.connection.reason : null;
  const isGone = isDeleted || isNotFound || endCause !== null;

  useEffect(() => {
    if (!isDeleted && !isNotFound) return;
    void queryClient.invalidateQueries({ queryKey: ["chats"] });
  }, [isDeleted, isNotFound, chatId, queryClient]);

  const leaveChat = () => {
    setSearchParams(writeNav(searchParams, { chatId: null }), {
      replace: true,
    });
  };

  const isDenied =
    !isGone &&
    (chatState.state === "denied" || session.connection.state === "denied");
  const isWarming =
    !isGone &&
    !isDenied &&
    (chatState.state === "warming_up" ||
      session.connection.state === "warming_up");
  const isErrored = !isGone && chatState.state === "errored";
  const warmingStalled = useWarmingStalled(isWarming);
  const connectionPhase = useConnectionPhase({
    chatId,
    warming: isWarming,
    stalled: warmingStalled,
    open: session.connection.state === "open",
  });
  const retryWarming = () => {
    chatState.retry();
    session.reconnect();
  };
  const viewerReconnectLabel = actor.canAct
    ? null
    : session.connection.state === "parked"
      ? t("connParkedViewer")
      : session.connection.state === "closed"
        ? `${t("connDisconnected")} — ${session.connection.reason} — ${t("connClickToReconnect")}`
        : null;

  return (
    <div className="flex h-full flex-col bg-[var(--color-background)] text-[var(--color-text)]">
      <ChatHeader
        chatId={chatId}
        agent={agent}
        timeline={session.timeline}
        historyComplete={!(session.historyPaging?.hasMore ?? false)}
        start={headerStart}
        actions={headerAction}
        end={headerEnd}
      />
      {!isDenied && !isGone && session.errors.length > 0 && (
        <div className="shrink-0 border-b border-[var(--color-border)] bg-red-500/10 px-3 py-1.5 font-mono text-sm text-red-500">
          {session.errors[session.errors.length - 1]}
        </div>
      )}
      {}
      {notice && (
        <div
          className="shrink-0 border-b border-[var(--color-border)] bg-amber-500/10 px-3 py-1.5 font-mono text-sm text-amber-600"
          data-testid="chat-notice"
        >
          {notice}
        </div>
      )}
      {session.rememberNotice && (
        <div
          role="status"
          className="shrink-0 border-b border-[var(--color-border)] bg-amber-500/10 px-3 py-1.5 font-mono text-sm text-amber-600"
        >
          {session.rememberNotice}
        </div>
      )}
      {!isDenied && !isGone && (
        <ConnectionState
          phase={connectionPhase}
          detail={isWarming ? chatState.notice : null}
          onRetry={retryWarming}
          className="mx-3 mt-2 w-auto max-w-none shrink-0"
        />
      )}
      {session.heldMessages.map((text, i) => (
        <div
          key={i}
          role="status"
          className="shrink-0 truncate border-b border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 font-mono text-sm text-[var(--color-text-dim)]"
        >
          {t("sendsWhenReady")} {t("chatQuoted", { text })}
        </div>
      ))}
      {isErrored && chatState.error && (
        <div className="shrink-0 flex items-center gap-3 border-b border-[var(--color-border)] bg-red-500/10 px-3 py-1.5 font-mono text-sm text-red-500">
          <span>{chatState.error}</span>
          <button
            type="button"
            onClick={chatState.retry}
            className="rounded-md border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-caption hover:bg-red-500/20"
          >
            {t("retry")}
          </button>
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        {}
        {!isDenied && !isGone && (
          <ErrorBoundary
            onError={(error, info) =>
              logger("chat").error(
                "chat view crashed",
                error,
                info.componentStack,
              )
            }
            fallback={({ error, reset }) => (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                <div className="text-sm font-medium text-[var(--color-text)]">
                  {t("chatViewCrashed")}
                </div>
                <div className="max-w-md font-mono text-[12px] text-[var(--color-text-dim)]">
                  {error.message}
                </div>
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-1 text-[12px] hover:bg-[var(--color-surface)]"
                >
                  {t("chatViewReload")}
                </button>
              </div>
            )}
          >
            <ChatActorContext.Provider value={actor}>
              <ChatAgentContext.Provider value={agent}>
                <RuntimeProvider
                  session={session}
                  canAct={actor.canAct}
                  isSendDisabled={sessionChatId === null}
                >
                  {}
                  <VoiceChatIdProvider chatId={chatId}>
                    <SessionOptsProvider chatId={chatId} session={session}>
                      <ComposerAttachmentsProvider>
                        <FileMentionProvider>
                          <ChatDropZone>
                            {}
                            <ContextStatusContext.Provider
                              value={session.contextStatus}
                            >
                              <Thread
                                chatId={chatId}
                                pendingMessage={pendingMessage}
                                // The pod heads a replay with the oldest
                                // entry it holds: none means no history.
                                historyEmpty={
                                  session.historyPaging?.cursor === null
                                }
                                beforeComposer={
                                  <ComposerContextBar
                                    contextStatus={session.contextStatus}
                                  />
                                }
                              />
                            </ContextStatusContext.Provider>
                          </ChatDropZone>
                        </FileMentionProvider>
                      </ComposerAttachmentsProvider>
                    </SessionOptsProvider>
                  </VoiceChatIdProvider>
                </RuntimeProvider>
              </ChatAgentContext.Provider>
            </ChatActorContext.Provider>
          </ErrorBoundary>
        )}

        {}
        {isDenied && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[var(--color-background)]/90 backdrop-blur-sm">
            <div className="flex max-w-md flex-col items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-7 shadow-md">
              <NoAccessPanel kind="chat" sharerIds={chatState.sharers} />
            </div>
          </div>
        )}

        {}
        {isDeleted && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[var(--color-background)]/90 backdrop-blur-sm">
            <div className="flex max-w-md flex-col items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-7 shadow-md">
              <ChatDeletedPanel onBack={leaveChat} />
            </div>
          </div>
        )}

        {endCause !== null && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[var(--color-background)]/90 backdrop-blur-sm">
            <div className="flex max-w-md flex-col items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-7 shadow-md">
              <ChatEndedPanel cause={endCause} onBack={leaveChat} />
            </div>
          </div>
        )}

        {isNotFound && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[var(--color-background)]/90 backdrop-blur-sm">
            <div className="flex max-w-md flex-col items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-7 shadow-md">
              <ChatNotFoundPanel onBack={leaveChat} />
            </div>
          </div>
        )}

        {!isWarming &&
          !isDenied &&
          !isGone &&
          session.connection.state !== "open" &&
          session.connection.state !== "idle" && (
            <div className="absolute end-3 top-2 z-10">
              {viewerReconnectLabel !== null ? (
                <button
                  type="button"
                  onClick={session.reconnect}
                  className={`${CONNECTION_PILL_CLASS} hover:bg-[var(--color-surface)]`}
                >
                  {viewerReconnectLabel}
                </button>
              ) : (
                <div role="status" className={CONNECTION_PILL_CLASS}>
                  {session.connection.state === "connecting"
                    ? t("connConnecting")
                    : session.connection.state === "parked"
                      ? t("connParked")
                      : session.connection.state === "paused"
                        ? t("connPausedAway")
                        : `${t("connDisconnected")} — ${session.connection.reason}`}
                </div>
              )}
            </div>
          )}
      </div>
    </div>
  );
}

function ChatDropZone({ children }: { children: React.ReactNode }) {
  const attachments = useComposerAttachmentsContext();
  const { canAct } = useCurrentChatActor();

  useEffect(() => {
    if (!attachments) return;
    return subscribeAttachmentInsert((item) => {
      attachments.add({
        path: item.path,
        name: item.name,
        isDir: item.isDir,
      });
    });
  }, [attachments]);

  const [{ isOver, canDrop }, dropRef] = useDrop<
    ArboristDragItem,
    void,
    { isOver: boolean; canDrop: boolean }
  >(
    () => ({
      accept: ARBORIST_NODE_TYPE,
      canDrop: () => canAct,
      drop: (item) => {
        if (!attachments) return;
        for (const id of item.dragIds) {
          const parsed = arbIdToPath(id);
          if (!parsed) continue;
          attachments.add({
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
    [attachments, canAct],
  );

  const [nativeOver, setNativeOver] = useState(false);
  const upload = useUploadAndAttach((...items) => {
    if (!attachments) return;
    for (const it of items)
      attachments.add({ path: it.path, name: it.name, isDir: it.isDir });
  });

  const showOverlay = isOver && canDrop;

  return (
    <div
      ref={dropRef as unknown as React.Ref<HTMLDivElement>}
      className="relative h-full"
      onDragOver={(e) => {
        if (!hasNativeFiles(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = canAct ? "copy" : "none";
        if (canAct && !nativeOver) setNativeOver(true);
      }}
      onDragEnter={(e) => {
        if (canAct && hasNativeFiles(e)) setNativeOver(true);
      }}
      onDragLeave={(e) => {
        const next = e.relatedTarget as Node | null;
        if (!next || !e.currentTarget.contains(next)) setNativeOver(false);
      }}
      onDrop={async (e) => {
        if (!hasNativeFiles(e)) return;
        e.preventDefault();
        setNativeOver(false);
        if (!canAct) return;
        const dropped = await collectDroppedFiles(e.dataTransfer);
        if (dropped.length) upload.mutate(filesToUploads(dropped, ""));
      }}
    >
      {(showOverlay || nativeOver) && (
        <div className="pointer-events-none absolute inset-2 z-10 flex items-center justify-center rounded-xl border-2 border-dashed border-[var(--color-accent)] bg-[var(--color-accent)]/5">
          <span className="rounded-md bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-accent)]">
            {nativeOver
              ? t("chatDropUploadAttach")
              : t("chatDropInsertReference")}
          </span>
        </div>
      )}
      {children}
      {upload.conflictDialog}
    </div>
  );
}
