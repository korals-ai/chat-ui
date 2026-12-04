// Every key starts with "console" (tests/i18n.test.ts checks it).
export const en = {
  consoleTitle: "{@Provider} console",
  consoleManaging: "Managing {name} ({slug})",
  consoleCancel: "Cancel",
  consoleClose: "Close",
  consoleSave: "Save",
  consoleSaving: "Saving…",
  consoleLoadingTeams: "Loading {@teams}…",
  consoleNoTeams: "No {@teams} yet.",
  consoleUnnamedTeam: "(unnamed {@team})",

  consoleBrandTitle: "Branding",
  consoleBrandIntro:
    "Your product name, logo and empty-chat copy. Leave a field blank to use the platform default. Changes apply to your UI on its next load.",
  consoleBrandLoading: "Loading branding…",
  consoleBrandSaved: "Branding saved. Applies to your UI on its next load.",
  consoleBrandProductName: "Product name",
  consoleBrandProductNamePlaceholder: "e.g. Acme Analytics",
  consoleBrandTagline: "Tagline",
  consoleBrandLogoUrl: "Logo URL",
  consoleBrandLogoUrlPlaceholder: "https://… or /path or data:image/…",
  consoleBrandHeading: "Empty-chat heading",
  consoleBrandSubtext: "Empty-chat subtext",
  consoleBrandQuickStartsLabel: "Quick-start prompts (one per line)",
  consoleBrandTerms: "Terms of Service (markdown)",
  consoleBrandPrivacy: "Privacy Policy (markdown)",
  consoleBrandLegalHelp:
    "Shown at /terms and /privacy. {legalEntity}, {domain}, {legalEmail}, {privacyEmail}, {operatorAddress} and {serviceDescription} take your brand's values. Leave empty to show that it is not published.",
  consoleBrandQuickStarts: "Quick-start prompts",
  consoleBrandLog: "Show the log",
  consoleBrandLogHelp:
    "A Log tab beside the chat listing the commands, files and websites the assistant works on.",
  consoleBrandProGrid: "Full table grid",
  consoleBrandProGridHelp:
    "Assistant tables open in the full grid: charts, column chooser, grouping. Needs an AG Grid Enterprise licence in the install; without one each grid briefly shows a trial notice.",
  consoleBrandAiToolkit: "Ask the table",
  consoleBrandAiToolkitHelp:
    "A box on full-grid tables where a member types what to filter, sort or group; the request runs as a short private chat on the team's model.",
  consoleBrandSave: "Save branding",

  consoleFilesIntro:
    "Top-level {md} files (e.g. {agents}) are the agent's instructions, joined in path order; files under {skillsDir} are skills. Changes apply at the next message in every chat of your {@teams}.",
  consoleFilesLoading: "Loading files…",
  consoleFilesEmpty: "No files yet. Add one below.",
  consoleFileMeta: "{size} · updated {when}",
  consoleFileOpen: "Open",
  consoleFileEditing: "Editing",
  consoleFileEditingPath: "Editing {path}",
  consoleFileDelete: "Delete",
  consoleFileConfirmDelete: "Confirm delete",
  consoleFileLoadingContent: "Loading content…",
  consoleFileContentOf: "Content of {path}",
  consoleFileSaved: "Saved {path}. Applies at the next message.",
  consoleFileCreated: "Created {path}. Applies at the next message.",
  consoleFileDeleted: "Deleted {path}. Applies at the next message.",
  consoleFileRestored:
    "Restored {path} to version #{seq}. Applies at the next message.",
  consoleAddFileTitle: "Add a file",
  consoleAddFileHelp:
    "An instruction file is one top-level {md} name (letters, digits, {dot}, {underscore}, {dash}), e.g. {agents} or {tone}; {claude} is refused. A skill file goes under {skillsDir} with a lowercase name of letters, digits and dashes, e.g. {skillExample}.",
  consoleAddFilePath: "Path",
  consoleAddFileContent: "Content",
  consoleAddFileContentLabel: "New file content",
  consoleCreating: "Creating…",
  consoleCreate: "Create",

  consoleHistoryTitle: "History",
  consoleHistoryIntro:
    "Every save is kept. Restoring saves that version again as the newest one.",
  consoleHistoryLoading: "Loading history…",
  consoleHistoryDeleted: "deleted",
  consoleHistoryCurrent: "current",
  consoleHistoryRestore: "Restore",
  consoleHistoryRestoring: "Restoring…",
  consoleHistoryShowContent: "Show content",

  consoleModelsTitle: "Models",
  consoleModelsIntro:
    "Which AI models your {@teams} can use. Checked models are the default for every {@team}; expand a {@team} below to narrow (or widen) just that {@team}, up to your granted set.",
  consoleModelsNotGranted: "Not granted to you (ask the platform): {models}",
  consoleModelsSaveDefaults: "Save default models",
  consoleModelsUseAllGranted: "Use all granted",
  consoleModelsDefaultsReset:
    "Default models reset: {@teams} get every granted model.",
  consoleModelsDefaultsSaved:
    "Default models saved. Applies to every {@team} without an override.",
  consoleModelsPerTeam: "Per-{@team} overrides",
  consoleModelsInherits: "inherits default",
  consoleModelsOverrideCount_one: "override: {n} model",
  consoleModelsOverrideCount_other: "override: {n} models",
  consoleModelsEdit: "Edit",
  consoleModelsSaveOverride: "Save override",
  consoleModelsClearOverride: "Clear override",
  consoleModelsOverrideCleared: "{team} now inherits the default models.",
  consoleModelsOverrideSaved: "Saved model override for {team}.",

  consolePricingTitle: "Your prices",
  consolePricingIntro:
    "What your {@teams} pay, as a multiple of what their usage costs: the AI model's own price, and the compute list price for workspaces, sandboxes and apps. The platform charges you its own price for the same usage from your platform balance; what your {@teams} pay above it is yours.",
  consolePricingLoading: "Loading your prices…",
  consolePricingCurrentLabel: "Current prices",
  consolePricingModel: "AI models",
  consolePricingCompute: "Compute",
  consolePricingResourceLine:
    "{resource}: your {@teams} pay {price} the cost; the platform charges you {wholesale}.",
  consolePricingExample:
    "{resource}: on {cost} of cost, your {@team} pays {price}, the platform charges you {wholesale}, and you keep {keeps}.",
  consolePricingRecentChanges: "Recent changes",
  consolePricingChangesLabel: "Price changes",
  consolePricingChangeLine:
    "AI models {model}, compute {compute} (platform {modelWholesale}, {computeWholesale})",
  consolePricingEditTitle: "Change your prices",
  consolePricingModelLabel: "AI models (times the cost)",
  consolePricingComputeLabel: "Compute (times the cost)",
  consolePricingInvalid:
    "Enter a number like 1.5, from 0 to 100, with up to four decimal places.",
  consolePricingBelowWholesale:
    "{resource} at {price} is under what the platform charges you ({wholesale}): you would pay {loss} on every {cost} of cost.",
  consolePricingSave: "Save prices",
  consolePricingSaveFailed: "Your prices were not changed. {detail}",
  consolePricingSaved:
    "Prices saved. From now on your {@teams} pay {model} the cost for AI models and {compute} for compute.",
  consolePricingUnchanged: "These are already your prices. Nothing changed.",
  consolePricingConfirmTitle:
    "Change your prices to {model} for AI models and {compute} for compute?",
  consolePricingConfirmBody:
    "Your {@teams} pay the new prices for usage from the moment you save. Usage before that keeps the price it had.",
  consolePricingConfirm: "Change prices",
  consoleOwnerBalanceLine: "Your balance with the platform: {amount}",
  consoleOwnerBalanceEmpty:
    "Your balance is used up, so your teams can't start new work (running work finishes). Ask the platform to add to your balance.",
  consoleOwnerBalanceLow:
    "Your balance is running low. Ask the platform to add to it before it runs out.",

  consolePromoTitle: "Promo credit",
  consolePromoIntro:
    "Give one of your {@teams} free credit, for example for a campaign. It is your own marketing cost: what you give is taken off what the platform owes you. Only {@teams} that pay in advance can receive it.",
  consolePromoNoCurrency:
    "Your billing currency is not set yet, so promo credit can't be given. Ask the platform to set it.",
  consolePromoGivenHeading: "Promo credit given",
  consolePromoGivenListLabel: "Promo credit given to {team}",
  consolePromoNoneYet: "None yet.",
  consolePromoGrantGiven: "promo credit",
  consolePromoGrantTakenBack: "taken back",
  consolePromoGrantReason: "Reason: {note}",
  consolePromoTakeBack: "Take back",
  consolePromoTakenBack: "Taken back",
  consolePromoAdded: "Added {amount} of promo credit to {team}.",
  consolePromoAlreadyGiven:
    "This credit was already given. Nothing new was added.",
  consolePromoTookBack: "Took back {amount} of promo credit.",
  consolePromoAlreadyTakenBack:
    "This credit was already taken back. Nothing changed.",
  consolePromoGiveFormLabel: "Give promo credit to {team}",
  consolePromoAmountLabel: "Amount ({currency})",
  consolePromoAmount: "Amount",
  consolePromoReference: "Campaign or reference",
  consolePromoReferencePlaceholder: "e.g. spring-launch",
  consolePromoNoteLabel: "Note (optional)",
  consolePromoNote: "Note",
  consolePromoAmountInvalid: "Enter an amount like 25 or 25.50.",
  consolePromoGiveFailed: "The credit was not added. {detail}",
  consolePromoAdding: "Adding…",
  consolePromoGive: "Give promo credit",
  consolePromoGiveAmount: "Give {amount} promo credit",
  consolePromoTakeBackTitle: "Take back this promo credit?",
  consolePromoTakeBackBody:
    "{amount} ({reference}) comes off {team}'s credit, even if that leaves them below zero, and is no longer taken off what the platform owes you. This can only be done once.",
  consolePromoReason: "Reason",
  consolePromoTakeBackFailed: "The credit was not taken back. {detail}",
  consolePromoTakingBack: "Taking back…",
  consolePromoTakeBackConfirm: "Take back credit",
  consoleFilePathClaudeReserved:
    "CLAUDE.md is reserved. Name the instruction file AGENTS.md (or another .md name).",
  consoleFilePathSkillName:
    "A skill name uses lowercase letters, digits and dashes (up to 64).",
  consoleFilePathSkillFolder:
    "Put the skill's files inside its folder, e.g. {example}.",
  consoleFilePathShape:
    "Use a top-level .md file (e.g. AGENTS.md), a skill file under {root}/<name>/, or a role file {agents}/<name>.md.",
  consoleFilePathRoleName:
    "A role name uses lowercase letters, digits and dashes (up to 64).",

  consoleToolsTitle: "Tools",
  consoleToolsIntro:
    "Which tools your {@teams}' assistant can use. Checked tools are the default for every {@team}; expand a {@team} below to narrow (or widen) just that {@team}, up to your granted set.",
  consoleToolsNotGranted: "Not granted to you (ask the platform): {tools}",
  consoleToolsSaveDefaults: "Save default tools",
  consoleToolsUseAllGranted: "Use all granted",
  consoleToolsDefaultsReset:
    "Default tools reset: {@teams} get every granted tool.",
  consoleToolsDefaultsSaved:
    "Default tools saved. Applies to every {@team} without an override.",
  consoleToolsOverrideCount_one: "override: {n} tool",
  consoleToolsOverrideCount_other: "override: {n} tools",
  consoleToolsOverrideCleared: "{team} now inherits the default tools.",
  consoleToolsOverrideSaved: "Saved tool override for {team}.",

  consoleMcpTitle: "Remote MCP servers",
  consoleMcpIntro:
    "MCP servers every {@team} of your {@provider} reaches. The address is fixed once saved; a token is stored sealed and never shown again.",
  consoleMcpNone: "No server yet.",
  consoleMcpEnabled: "Enabled",
  consoleMcpSendUser: "Send the signed-in user",
  consoleMcpSendUserHint:
    "Each call tells this server which of your users is calling, with a signed note that lasts 5 minutes and works only for this server's address. Turn it on only for a server you run.",
  consoleMcpAddTitle: "Add a server",
  consoleMcpSlug: "Name (letters, digits, dashes)",
  consoleMcpSlugPlaceholder: "crm",
  consoleMcpUrl: "Server address",
  consoleMcpUrlPlaceholder: "https://mcp.example.com/mcp",
  consoleMcpDescription: "What it is for",
  consoleMcpToken: "Bearer token (optional)",
  consoleMcpAdd: "Add server",

  consoleEditHeading: "Heading",
  consoleEditSubtext: "Subtext",
  consoleEditQuickStarts: "Quick starts",
  consoleEditPersona: "Assistant instructions",
  consoleEditPersonaHint:
    "Your {@provider}'s AGENTS.md: what the assistant is told for every {@team}. Applies from the next message.",
  consoleEditBrandHint: "Every {@team} of your {@provider} sees this.",
  consoleEditLinesHint:
    "One per line. Every {@team} of your {@provider} sees these.",
  consoleEditBarLabel: "Edit as {@provider} admin",
  consoleEditViewAsMember: "View as member",
  consoleEditShowControls: "Show {@provider} edit controls",
} as const;

export type ConsoleKey = keyof typeof en;
