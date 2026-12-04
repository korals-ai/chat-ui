import type { ToolApprovalResponse } from "@assistant-ui/react";
import type { FC } from "react";

import { useCurrentChatActor } from "@/hooks/useChatActor";
import { logger } from "@/lib/log";
import AskUserQuestionPicker from "@/pages/Workspace/AskUserQuestionPicker";
import PermissionModal from "@/pages/Workspace/PermissionModal";
import type { ToolApproval } from "@/runtime/toolApproval";

const log = logger("approval");

export const ToolApprovalPrompt: FC<{
  toolName: string;
  args: Record<string, unknown>;
  approval: ToolApproval;
  respondToApproval: (response: ToolApprovalResponse) => Promise<void>;
}> = ({ toolName, args, approval, respondToApproval }) => {
  const actor = useCurrentChatActor();

  if (!actor.canAct) {
    return (
      <PermissionModal
        toolName={toolName}
        input={args}
        prompt={approval.prompt}
        viewerOfOwner={{ ownerName: actor.ownerName }}
      />
    );
  }

  const respond = (response: ToolApprovalResponse) => {
    respondToApproval(response).catch((err: unknown) =>
      log.error("tool approval not recorded", err),
    );
  };

  if (approval.display === "questions") {
    return (
      <AskUserQuestionPicker
        input={args}
        onAnswer={(answers) => respond({ answers })}
        onSkip={() => respond({ approved: false })}
      />
    );
  }

  return (
    <PermissionModal
      toolName={toolName}
      input={args}
      prompt={approval.prompt}
      options={approval.options ?? []}
      onChoose={(optionId) => respond({ optionId })}
    />
  );
};
