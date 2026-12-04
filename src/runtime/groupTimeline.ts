import type { ThreadMessage, ThreadMessageLike } from "@assistant-ui/react";

import type { TimelineItem } from "@/lib/chatSessionPool";
import { isDelegationTool } from "@/lib/roleDelegation";
import { stripLeadingSenderPrefix } from "@/lib/senderPrefix";
import { approvalFromRequest } from "@/runtime/toolApproval";
import type { PermissionRequest } from "@/types/agentProtocol";

type Part = { type: string; [k: string]: unknown };

function approvalToolCallId(request: PermissionRequest): string {
  return request.tool_use_id || `permission:${request.request_id}`;
}

function withApprovalTarget(
  timeline: readonly TimelineItem[],
  request: PermissionRequest | null,
): readonly TimelineItem[] {
  if (!request) return timeline;
  const id = approvalToolCallId(request);
  if (timeline.some((item) => item.kind === "tool" && item.id === id)) {
    return timeline;
  }
  return [
    ...timeline,
    {
      kind: "tool",
      id,
      messageId: id,
      name: request.tool_name,
      input: request.input,
    },
  ];
}

type ToolItem = Extract<TimelineItem, { kind: "tool" }>;

function parentOf(item: TimelineItem): string | undefined {
  return item.kind === "assistant_text" ||
    item.kind === "thinking" ||
    item.kind === "tool"
    ? item.parentToolUseId
    : undefined;
}

// A delegated role's items move under the Agent (Task) call they belong to,
// whenever they arrived: a background role keeps streaming after the lead's
// reply and turn, and parallel roles interleave. A call waiting on the
// person's approval stays in the reply, where it can be answered. An item
// whose call is not in the timeline is never shown as the lead's.
function splitRoleItems(
  timeline: readonly TimelineItem[],
  approvalTarget: string | null,
): { top: TimelineItem[]; children: Map<string, TimelineItem[]> } {
  const calls = new Set(
    timeline.flatMap((item) => (item.kind === "tool" ? [item.id] : [])),
  );
  const top: TimelineItem[] = [];
  const children = new Map<string, TimelineItem[]>();
  for (const item of timeline) {
    const parent = parentOf(item);
    if (parent === undefined || item.id === approvalTarget) {
      top.push(item);
    } else if (calls.has(parent)) {
      const list = children.get(parent) ?? [];
      list.push(item);
      children.set(parent, list);
    }
  }
  return { top, children };
}

function nestedStatus(item: ToolItem): ThreadMessage["status"] {
  switch (item.task?.status) {
    case "running":
      return { type: "running" };
    case "failed":
      return { type: "incomplete", reason: "error", error: item.task.summary };
    case "stopped":
      return { type: "incomplete", reason: "cancelled" };
    default:
      return { type: "complete", reason: "stop" };
  }
}

// assistant-ui's sub-agent shape (ToolCallMessagePart.messages): the role's
// run as one nested assistant message, its task state in metadata.custom.
function roleMessages(
  item: ToolItem,
  children: ReadonlyMap<string, TimelineItem[]>,
): ThreadMessage[] | undefined {
  const own = children.get(item.id) ?? [];
  if (own.length === 0 && item.task === undefined) return undefined;
  const first = own.find((child) => child.kind !== "summary_marker");
  const sentAt =
    first && "sentAt" in first && first.sentAt ? first.sentAt : undefined;
  const message = {
    id: `${item.id}:role`,
    role: "assistant",
    createdAt: sentAt ? new Date(sentAt) : new Date(0),
    content: own.flatMap((child) => partsOf(child, children)),
    status: nestedStatus(item),
    metadata: {
      unstable_state: null,
      unstable_annotations: [],
      unstable_data: [],
      steps: [],
      custom: { task: item.task ?? null },
    },
  };
  return [message as unknown as ThreadMessage];
}

function toolPart(
  item: ToolItem,
  children: ReadonlyMap<string, TimelineItem[]>,
): Part {
  const messages = isDelegationTool(item.name)
    ? roleMessages(item, children)
    : undefined;
  return {
    type: "tool-call",
    toolCallId: item.id,
    toolName: item.name,
    args: item.input,
    argsText: safeJson(item.input),
    result: item.result?.content,
    isError: item.result?.isError,
    ...(messages ? { messages } : {}),
  };
}

function partsOf(
  item: TimelineItem,
  children: ReadonlyMap<string, TimelineItem[]>,
): Part[] {
  switch (item.kind) {
    case "assistant_text":
      return [{ type: "text", text: item.text }];
    case "thinking":
      return [{ type: "reasoning", text: item.text }];
    case "tool":
      return [toolPart(item, children)];
    default:
      return [];
  }
}

export function groupTimeline(
  rawTimeline: readonly TimelineItem[],
  pendingPermission: PermissionRequest | null,
): ThreadMessageLike[] {
  const approvalTarget = pendingPermission
    ? approvalToolCallId(pendingPermission)
    : null;
  const { top: timeline, children } = splitRoleItems(
    withApprovalTarget(rawTimeline, pendingPermission),
    approvalTarget,
  );
  const out: ThreadMessageLike[] = [];
  let current: {
    parts: Part[];
    firstItemId: string;
    sentAt?: string;
    lastSentAt?: string;
  } | null = null;
  // The turn starts with the person's message; a reply's live timer and its
  // "Worked for" run from there.
  let turnStartedAt: string | undefined;

  const flush = () => {
    if (!current) return;
    const custom = {
      ...(current.sentAt ? { sentAt: current.sentAt } : {}),
      ...(current.lastSentAt ? { lastSentAt: current.lastSentAt } : {}),
      ...(turnStartedAt ? { turnStartedAt } : {}),
    };
    out.push({
      id: current.firstItemId,
      role: "assistant",
      content: current.parts as unknown as ThreadMessageLike["content"],
      ...(current.sentAt ? { createdAt: new Date(current.sentAt) } : {}),
      ...(Object.keys(custom).length > 0 ? { metadata: { custom } } : {}),
    });
    current = null;
  };

  for (const item of timeline) {
    if (item.kind === "summary_marker") {
      flush();
      out.push({
        id: item.id,
        role: "assistant",
        content: [{ type: "text", text: "" }],
        metadata: { custom: { summaryMarker: true } },
      });
      continue;
    }

    if (item.kind === "user") {
      flush();
      turnStartedAt = item.sentAt;
      const text =
        item.sender || item.sentAt
          ? item.text
          : stripLeadingSenderPrefix(item.text);
      out.push({
        id: item.id,
        role: "user",
        content: [{ type: "text", text }],
        ...(item.sentAt ? { createdAt: new Date(item.sentAt) } : {}),
        ...(item.sender || item.sentAt || item.entryId
          ? {
              metadata: {
                custom: {
                  sender: item.sender,
                  sentAt: item.sentAt,
                  ...(item.entryId ? { entryId: item.entryId } : {}),
                },
              },
            }
          : {}),
      });
      continue;
    }

    if (!current) {
      current = {
        parts: [],
        firstItemId: item.id,
        sentAt: item.sentAt,
      };
    } else if (!current.sentAt && item.sentAt) {
      current.sentAt = item.sentAt;
    }
    if (item.sentAt) current.lastSentAt = item.sentAt;

    if (item.kind === "assistant_text") {
      current.parts.push({ type: "text", text: item.text });
    } else if (item.kind === "thinking") {
      current.parts.push({ type: "reasoning", text: item.text });
    } else if (item.kind === "tool") {
      current.parts.push({
        ...toolPart(item, children),
        ...(pendingPermission && item.id === approvalTarget
          ? { approval: approvalFromRequest(pendingPermission) }
          : {}),
      });
    }
  }

  flush();
  return out;
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}
