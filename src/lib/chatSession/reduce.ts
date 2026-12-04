// The event reducer: one server frame applied to a chat's state. Pure apart
// from the de-dup sets the caller passes in.
import { t } from "@/i18n";
import type { ServerEvent, TaskStatusEvent } from "@/types/agentBridge";
import type { ContentBlock } from "@/types/agentProtocol";

import type { ChatSessionState, TimelineItem } from "./types";

const SUBSCRIBER_LAGGED_ERROR_CODE = "subscriber_lagged";

// The pod's answer to an auth frame naming no bind for this socket; its
// 4401 follows and the entry reconnects with its new token, so it is a
// reconnect notice, not an error.
const REAUTH_REFUSED_ERROR_CODE = "reauth_refused";

const OWNER_ONLY_ERROR_CODE = "owner_only";

export function isOwnerOnlyRefusal(event: ServerEvent): boolean {
  return event.type === "error" && event.code === OWNER_ONLY_ERROR_CODE;
}

export function applyEvent(
  prev: ChatSessionState,
  event: ServerEvent,
  seenIds: Set<string>,
  messageBlockCounts: Map<string, number>,
): ChatSessionState {
  if (prev.notice !== null && event.type !== "error") {
    prev = { ...prev, notice: null, noticeCode: null };
  }
  if (
    prev.rememberNotice !== null &&
    (event.type === "user_message" || event.type === "session_ready")
  ) {
    prev = { ...prev, rememberNotice: null };
  }
  switch (event.type) {
    case "session_ready":
      return {
        ...prev,
        pendingPermission: null,
        session: {
          sessionId: event.session_id,
          cwd: event.cwd,
          model: event.model,
          tools: event.tools,
          permissionMode: event.permission_mode,
        },
      };

    case "user_message": {
      const display = event.sender?.display;
      if (event.sent_at && display) {
        const eventKey = `user:${event.sent_at}·${display}·${event.text}`;
        if (seenIds.has(eventKey)) return prev;
        seenIds.add(eventKey);
        return {
          ...prev,
          timeline: [
            ...prev.timeline,
            {
              kind: "user",
              id: crypto.randomUUID(),
              ...(event.entry_id ? { entryId: event.entry_id } : {}),
              text: event.text,
              sender: { display, userId: event.sender?.user_id },
              sentAt: event.sent_at,
            },
          ],
        };
      }
      const tail = prev.timeline[prev.timeline.length - 1];
      if (tail && tail.kind === "user" && tail.text === event.text) {
        return prev;
      }
      return {
        ...prev,
        timeline: [
          ...prev.timeline,
          {
            kind: "user",
            id: crypto.randomUUID(),
            ...(event.entry_id ? { entryId: event.entry_id } : {}),
            text: event.text,
            sentAt: event.sent_at,
          },
        ],
      };
    }

    case "assistant_message": {
      const eventKey = `evt:${event.message_id}:${eventContentHash(event.content)}`;
      if (seenIds.has(eventKey)) return prev;
      seenIds.add(eventKey);
      const startIndex = messageBlockCounts.get(event.message_id) ?? 0;
      const incoming = itemsFromBlocks(
        event.message_id,
        event.content,
        startIndex,
        event.sent_at,
        event.parent_tool_use_id,
      );
      messageBlockCounts.set(
        event.message_id,
        startIndex + event.content.length,
      );
      for (const item of incoming) seenIds.add(item.id);
      if (incoming.length === 0) return prev;
      return { ...prev, timeline: prev.timeline.concat(incoming) };
    }

    case "tool_result":
      return {
        ...prev,
        timeline: prev.timeline.map((item) =>
          item.kind === "tool" && item.id === event.tool_use_id
            ? {
                ...item,
                result: { content: event.content, isError: event.is_error },
              }
            : item,
        ),
      };

    case "task_status":
      return {
        ...prev,
        timeline: withTaskStatus(prev.timeline, event),
      };

    case "permission_request":
      return { ...prev, pendingPermission: event.request };

    case "permission_resolved":
      if (
        prev.pendingPermission &&
        event.request_id &&
        event.request_id !== prev.pendingPermission.request_id
      ) {
        return prev;
      }
      return {
        ...prev,
        pendingPermission: null,
        rememberNotice:
          event.remember_outcome === "failed"
            ? t("chatRememberFailed")
            : prev.rememberNotice,
      };

    case "turn_complete":
      return { ...prev, status: "idle" };

    case "status":
      // Only turn_complete ends a turn: a server from before turn_complete
      // existed sent "idle" at every turn start.
      return event.state === "idle" ? prev : { ...prev, status: event.state };

    case "context_status":
      return {
        ...prev,
        contextStatus: {
          usedFraction: event.used_fraction,
          level: event.level,
        },
      };

    case "history_slice":
      if (prev.historyPaging !== null || event.after_entry_id !== undefined)
        return prev;
      return {
        ...prev,
        historyPaging: {
          cursor: event.oldest_uuid,
          hasMore: event.has_more && event.oldest_uuid !== null,
          loading: false,
        },
      };

    case "summary_boundary": {
      if (!event.id) return prev;
      const key = `summary:${event.id}`;
      if (seenIds.has(key)) return prev;
      seenIds.add(key);
      return {
        ...prev,
        timeline: [...prev.timeline, { kind: "summary_marker", id: event.id }],
      };
    }

    case "model_switching":
      return { ...prev, switchingOpts: true };

    case "model_switched":
      return {
        ...prev,
        switchingOpts: false,
        status: "idle",
        session:
          prev.session && event.model
            ? { ...prev.session, model: event.model }
            : prev.session,
      };

    case "error": {
      const reconnecting =
        event.code === SUBSCRIBER_LAGGED_ERROR_CODE ||
        event.code === REAUTH_REFUSED_ERROR_CODE;
      return {
        ...prev,
        errors:
          event.fatal && !reconnecting
            ? [...prev.errors, event.message]
            : prev.errors,
        notice: reconnecting
          ? t("chatReconnecting")
          : !event.fatal && event.message !== "model_switch_failed"
            ? event.message
            : prev.notice,
        noticeCode: reconnecting
          ? null
          : !event.fatal && event.message !== "model_switch_failed"
            ? (event.code ?? null)
            : prev.noticeCode,
        status:
          (event.fatal && !reconnecting) ||
          event.message === "model_switch_failed" ||
          isOwnerOnlyRefusal(event)
            ? "idle"
            : prev.status,
        switchingOpts:
          event.message === "model_switch_failed" ? false : prev.switchingOpts,
      };
    }
  }
  return prev;
}

// The timeline with a task_status applied to the call it names; unchanged
// when that call is not in it.
export function withTaskStatus(
  timeline: TimelineItem[],
  event: TaskStatusEvent,
): TimelineItem[] {
  const at = timeline.findIndex(
    (item) => item.kind === "tool" && item.id === event.tool_use_id,
  );
  if (at < 0) return timeline;
  const item = timeline[at] as Extract<TimelineItem, { kind: "tool" }>;
  const next = timeline.slice();
  next[at] = {
    ...item,
    task: {
      status: event.status,
      ...(event.summary ? { summary: event.summary } : {}),
    },
  };
  return next;
}

export function eventContentHash(content: ContentBlock[]): string {
  try {
    return JSON.stringify(content);
  } catch {
    return `${content.length}-fallback`;
  }
}

export function itemsFromBlocks(
  messageId: string,
  blocks: ContentBlock[],
  startIndex: number,
  sentAt?: string,
  parentToolUseId?: string,
): TimelineItem[] {
  const out: TimelineItem[] = [];
  const parent = parentToolUseId ? { parentToolUseId } : {};
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i]!;
    const cumulativeIdx = startIndex + i;
    if (block.type === "text") {
      out.push({
        kind: "assistant_text",
        id: `${messageId}-${cumulativeIdx}`,
        messageId,
        text: block.text,
        sentAt,
        ...parent,
      });
    } else if (block.type === "tool_use") {
      out.push({
        kind: "tool",
        id: block.id,
        messageId,
        name: block.name,
        input: block.input,
        sentAt,
        ...parent,
      });
    } else if (block.type === "thinking") {
      const text = (block.thinking ?? "").trim();
      if (text) {
        out.push({
          kind: "thinking",
          id: `${messageId}-${cumulativeIdx}`,
          messageId,
          text,
          sentAt,
          ...parent,
        });
      }
    }
  }
  return out;
}
