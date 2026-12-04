import { isAskForHelpCardPart } from "@/lib/askForHelp";
import { isAskUserQuestionPart } from "@/lib/askUserQuestion";
import { isDeployAppCardPart } from "@/lib/deployApp";
import { isShowAppCardPart } from "@/lib/showApp";
import { isProposeProviderCardPart } from "@/lib/proposeProvider";
import { isProposeScheduleCardPart } from "@/lib/proposeSchedule";
import { isRoleDelegationPart } from "@/lib/roleDelegation";

export type TurnStep =
  | {
      kind: "tool";
      id: string;
      toolName: string;
      args: Record<string, unknown>;
      result?: unknown;
      isError: boolean;
    }
  | { kind: "thinking"; text: string };

type LoosePart = {
  type?: unknown;
  text?: unknown;
  toolCallId?: unknown;
  toolName?: unknown;
  args?: unknown;
  result?: unknown;
  isError?: unknown;
  approval?: unknown;
};

function asPart(raw: unknown): LoosePart | null {
  return typeof raw === "object" && raw !== null ? (raw as LoosePart) : null;
}

function hasPendingApproval(raw: unknown): boolean {
  const part = asPart(raw);
  return part?.type === "tool-call" && part.approval !== undefined;
}

export function partIsActivity(raw: unknown): boolean {
  if (
    isAskUserQuestionPart(raw) ||
    isAskForHelpCardPart(raw) ||
    isProposeScheduleCardPart(raw) ||
    isProposeProviderCardPart(raw) ||
    isDeployAppCardPart(raw) ||
    isShowAppCardPart(raw) ||
    isRoleDelegationPart(raw) ||
    hasPendingApproval(raw)
  )
    return false;
  return asPart(raw)?.type !== "text";
}

export function isActivityPart(
  parts: readonly unknown[],
  index: number,
): boolean {
  return partIsActivity(parts[index]);
}

export function awaitingUserAnswer(parts: readonly unknown[]): boolean {
  return parts.some(
    (raw) =>
      hasPendingApproval(raw) ||
      isAskForHelpCardPart(raw) ||
      (isAskUserQuestionPart(raw) && asPart(raw)?.result === undefined),
  );
}

export function isLastActivityRun(
  parts: readonly unknown[],
  indices: readonly number[],
): boolean {
  for (let i = parts.length - 1; i >= 0; i--) {
    if (isActivityPart(parts, i)) return indices.includes(i);
  }
  return false;
}

export function turnStepsFromParts(
  parts: readonly unknown[],
  indices?: readonly number[],
): TurnStep[] {
  const steps: TurnStep[] = [];
  const range = indices ?? parts.map((_p, i) => i);
  for (const i of range) {
    if (!isActivityPart(parts, i)) continue;
    const part = asPart(parts[i]);
    if (!part) continue;
    if (part.type === "reasoning" && typeof part.text === "string") {
      steps.push({ kind: "thinking", text: part.text });
    } else if (
      part.type === "tool-call" &&
      typeof part.toolCallId === "string" &&
      typeof part.toolName === "string"
    ) {
      steps.push({
        kind: "tool",
        id: part.toolCallId,
        toolName: part.toolName,
        args:
          typeof part.args === "object" && part.args !== null
            ? (part.args as Record<string, unknown>)
            : {},
        result: part.result,
        isError: part.isError === true,
      });
    }
  }
  return steps;
}

export function partsHaveVisibleContent(parts: readonly unknown[]): boolean {
  return parts.some((raw) => {
    const type = asPart(raw)?.type;
    return type === "text" || type === "reasoning";
  });
}
