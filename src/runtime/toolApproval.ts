import type {
  RespondToToolApprovalOptions,
  ToolApprovalAnswer,
  ToolApprovalOption,
  ToolApprovalQuestion,
  ToolCallMessagePart,
} from "@assistant-ui/react";

import { t } from "@/i18n";
import {
  ASK_USER_QUESTION_TOOL,
  askQuestionInputs,
  hasPreviewLayout,
  type AskQuestionInput,
} from "@/lib/askUserQuestion";
import type {
  PermissionDecision,
  PermissionRequest,
} from "@/types/agentProtocol";

export type ToolApproval = NonNullable<ToolCallMessagePart["approval"]>;

export const ALLOW_ONCE = "allow-once";
export const ALLOW_ALWAYS = "allow-always";
export const REJECT_ONCE = "reject-once";

export function toolApprovalOptions(): readonly ToolApprovalOption[] {
  return [
    { id: REJECT_ONCE, kind: "reject-once", label: t("chatApprovalDeny") },
    {
      id: ALLOW_ALWAYS,
      kind: "allow-always",
      label: t("chatApprovalAlwaysAllow"),
      description: t("chatApprovalAlwaysAllowHint"),
    },
    { id: ALLOW_ONCE, kind: "allow-once", label: t("chatApprovalAllow") },
  ];
}

const DENIED_MESSAGE = "User denied tool use.";
const SKIPPED_MESSAGE = "User skipped the question.";
const NO_OPTION = "(no option selected)";

export function approvalFromRequest(request: PermissionRequest): ToolApproval {
  const prompt = request.description || request.title;
  const base = { id: request.request_id, ...(prompt ? { prompt } : {}) };
  if (request.tool_name === ASK_USER_QUESTION_TOOL) {
    return {
      ...base,
      display: "questions",
      dismissible: true,
      questions: askQuestionInputs(request.input).map(questionFromInput),
    };
  }
  return { ...base, display: "decision", options: toolApprovalOptions() };
}

export function questionId(index: number): string {
  return String(index);
}

function questionFromInput(
  q: AskQuestionInput,
  index: number,
): ToolApprovalQuestion {
  return {
    id: questionId(index),
    prompt: q.question,
    ...(q.header ? { header: q.header } : {}),
    options: q.options.map((o) => ({
      id: o.label,
      label: o.label,
      ...(o.description ? { description: o.description } : {}),
    })),
    multiple: q.multiSelect === true,
    allowFreeform: true,
  };
}

export function permissionDecisionFromApproval(
  request: PermissionRequest,
  response: RespondToToolApprovalOptions,
): PermissionDecision {
  if (request.tool_name === ASK_USER_QUESTION_TOOL) {
    if (!response.approved || !response.answers) {
      return { behavior: "deny", message: SKIPPED_MESSAGE };
    }
    return {
      behavior: "allow",
      updatedInput: {
        ...request.input,
        answers: answerStrings(
          askQuestionInputs(request.input),
          response.answers,
        ),
      },
    };
  }
  if (!response.approved) {
    return { behavior: "deny", message: DENIED_MESSAGE };
  }
  return {
    behavior: "allow",
    updatedInput: request.input,
    remember: response.optionId === ALLOW_ALWAYS,
  };
}

function answerStrings(
  questions: readonly AskQuestionInput[],
  answers: Readonly<Record<string, ToolApprovalAnswer>>,
): Record<string, string> {
  const out: Record<string, string> = {};
  questions.forEach((q, index) => {
    const answer = answers[questionId(index)];
    const picked = [...(answer?.optionIds ?? [])];
    const typed = answer?.text?.trim() ?? "";
    if (hasPreviewLayout(q)) {
      let text = picked[0] ?? "";
      const preview = q.options.find((o) => o.label === text)?.preview;
      if (preview) text += ` selected preview:\n${preview}`;
      if (typed) text = `${text || NO_OPTION} notes: ${typed}`;
      out[q.question] = text;
      return;
    }
    if (typed) picked.push(`Other: ${typed}`);
    out[q.question] = q.multiSelect ? picked.join(", ") : (picked[0] ?? "");
  });
  return out;
}
