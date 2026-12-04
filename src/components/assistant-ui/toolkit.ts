import type { Toolkit } from "@assistant-ui/react";

import {
  ASK_FOR_HELP_TOOL,
  GATEWAY_ASK_FOR_HELP_TOOL,
  OLD_ASK_FOR_HELP_TOOL,
} from "@/lib/askForHelp";
import { ASK_USER_QUESTION_TOOL } from "@/lib/askUserQuestion";
import { DEPLOY_APP_TOOL } from "@/lib/deployApp";
import { PROPOSE_PROVIDER_TOOL } from "@/lib/proposeProvider";
import { PROPOSE_SCHEDULE_TOOL } from "@/lib/proposeSchedule";
import { AGENT_TOOL, TASK_TOOL } from "@/lib/roleDelegation";
import { SHOW_APP_TOOL } from "@/lib/showApp";

import { AskedQuestionToolUI } from "./AskedQuestionCard";
import { DeployAppToolUI } from "./DeployAppCard";
import { AskForHelpToolUI } from "./HelpRequestCard";
import { ProviderProposalToolUI } from "./ProviderProposalCard";
import { RoleActivityToolUI } from "./RoleActivityCard";
import { ScheduleProposalToolUI } from "./ScheduleProposalCard";
import { ShowAppToolUI } from "./ShowAppCard";

// The agent's tools run in the workspace pod; these entries only render their
// calls as cards. Every other tool call shows in the turn's activity line.
export const chatToolkit: Toolkit = {
  [ASK_USER_QUESTION_TOOL]: {
    type: "backend",
    display: "standalone",
    render: AskedQuestionToolUI,
  },
  [PROPOSE_SCHEDULE_TOOL]: {
    type: "backend",
    display: "standalone",
    render: ScheduleProposalToolUI,
  },
  [PROPOSE_PROVIDER_TOOL]: {
    type: "backend",
    display: "standalone",
    render: ProviderProposalToolUI,
  },
  [DEPLOY_APP_TOOL]: {
    type: "backend",
    display: "standalone",
    render: DeployAppToolUI,
  },
  [SHOW_APP_TOOL]: {
    type: "backend",
    display: "standalone",
    render: ShowAppToolUI,
  },
  [ASK_FOR_HELP_TOOL]: {
    type: "backend",
    display: "standalone",
    render: AskForHelpToolUI,
  },
  [GATEWAY_ASK_FOR_HELP_TOOL]: {
    type: "backend",
    display: "standalone",
    render: AskForHelpToolUI,
  },
  [OLD_ASK_FOR_HELP_TOOL]: {
    type: "backend",
    display: "standalone",
    render: AskForHelpToolUI,
  },
  // A hand-off to a role: Agent, or Task before Claude Code 2.1.
  [AGENT_TOOL]: {
    type: "backend",
    display: "standalone",
    render: RoleActivityToolUI,
  },
  [TASK_TOOL]: {
    type: "backend",
    display: "standalone",
    render: RoleActivityToolUI,
  },
};
