// The install's staff site (src/staff/). Every key starts with "staff"
// (tests/i18n.test.ts checks it).
export const en = {
  staffTitle: "Platform staff",
  staffNavLabel: "Staff pages",
  staffNavProviders: "{@Providers}",
  staffNavTools: "Tool catalog",
  staffNavFiles: "Platform files",
  staffNavConnectors: "Platform connectors",
  staffNavStaff: "Staff",
  staffSignOut: "Sign out",
  staffSigningIn: "Signing in…",
  staffSignInFailed: "Sign-in failed",
  staffSignInAgain: "Sign in again",
  staffNotStaffTitle: "Platform staff only",
  staffNotStaffBody:
    "This account holds no platform role. Ask a staff member to grant you one, then sign in again.",
  staffUnavailableTitle: "The staff pages are unavailable",

  staffOptional: "(optional)",
  staffListHint: "(one per line or comma-separated)",
  staffSaving: "Saving…",
  staffCreating: "Creating…",
  staffSaved: "Saved.",
  staffSaveChanges: "Save changes",
  staffDelete: "Delete",
  staffBackToProviders: "Back to {@providers}",

  staffProvidersTitle: "{@Providers}",
  staffProvidersListTitle: "Every {@provider}",
  staffProvidersNew: "New {@provider}",
  staffProvidersNone: "No {@providers} yet.",
  staffProvidersSlug: "Slug",
  staffProvidersName: "Display name",
  staffProvidersStatus: "Status",
  staffProvidersFiles: "Files",

  staffProviderNewTitle: "New {@provider}",
  staffProviderNewCore: "Core configuration",
  staffProviderCreate: "Create {@provider}",
  staffProviderOwnerId: "Owner id",
  staffProviderOwnerIdHint: "(the owner it belongs to)",
  staffProviderPlatform: "Platform",
  staffProviderPlatformHint:
    "(the slug of the platform it joins; its address is <name>.<platform domain>)",
  staffProviderMainName: "Name",
  staffProviderMainNameHint: "(its first address name; empty takes the slug)",
  staffProviderOrigins: "Origins",
  staffProviderInviteFrom: "Invite sender",
  staffProviderInviteFromHint:
    "(the From of invite and sign-in mail; an address the install may send as)",
  staffProviderIssuer: "Sign-in issuer",
  staffProviderIssuerHint:
    "(the exact iss; on the owner's default host, https://<owner>.<login zone>/realms/<realm>)",
  staffProviderMissing: "No {@provider} has this slug.",
  staffProviderCore: "Core configuration",
  staffProviderActive: "Active",
  staffProviderDisabled: "Disabled",
  staffProviderBrand: "Brand JSON",
  staffProviderBrandHint: "({} clears it)",
  staffProviderBrandInvalid: "The brand must be a JSON object.",

  staffIssuersTitle: "Sign-in issuers",
  staffIssuersIntro:
    "Tokens from every issuer here are accepted for this {@provider}; new sign-ins go to the one marked. Moving sign-in keeps the old issuer trusted, so signed-in users stay signed in until it is removed.",
  staffIssuerManaged: "made by identity",
  staffIssuerBrought: "brought",
  staffIssuerSignsInHere: "Signs in here",
  staffIssuerUseForSignIn: "Use for sign-in",
  staffIssuerStopTrusting: "Stop trusting",
  staffIssuerAddTitle: "Trust another issuer",
  staffIssuerAddIntro:
    "Leave the client blank for identity to create the clients there; fill client, logout URL and sign-up URL together to use existing ones.",
  staffIssuerClientId: "Client id",
  staffIssuerCliClientId: "CLI client id",
  staffIssuerLogoutUrl: "Logout URL (holds {return_to})",
  staffIssuerSignupUrl: "Sign-up URL",
  staffIssuerTrust: "Trust issuer",

  staffModelsTitle: "Model grants",
  staffModelsIntro:
    "Which approval-required models this {@provider} may offer. Default-granted models are always offered; the {@provider} picks its own defaults.",
  staffToolGrantsTitle: "Tool grants",
  staffToolGrantsIntro:
    "Which approval-required tools from the platform catalog this {@provider} may offer.",
  staffGrantGranted: "Granted",
  staffGrantDefault: "Granted by default",
  staffGrantNothing: "Nothing here needs a grant.",
  staffGrantSave: "Save grants",

  staffFontsTitle: "Document fonts",
  staffFontsIntro:
    "Fonts the office converter uses for every {@provider}'s documents, within a minute. Upload only a font from its publisher or another source you trust, never a file a {@provider} sent: the converter every {@team} shares parses it.",
  staffFontsNone: "No fonts yet: documents use the converter's stock fonts.",
  staffFontsFile: "Font file (.ttf or .otf, up to 16 MiB)",
  staffFontsUpload: "Upload font",

  staffCredentialTitle: "API credential",
  staffCredentialIntro:
    "The key the {@provider}'s own systems call /api/provider with. Minting a new one revokes the old.",
  staffCredentialShownOnce: "Copy it now: it is not shown again.",
  staffCredentialActive: "An active credential, created {when}.",
  staffCredentialNone: "No active credential.",
  staffCredentialMint: "Mint new key",
  staffCredentialRevoke: "Revoke",
  staffCredentialConfirmRevoke: "Confirm revoke",

  staffToolsTitle: "Tool catalog",
  staffToolsOffered: "Offered tools",
  staffToolsIntro:
    "A tool not listed here is offered to nobody. A default tool reaches every {@provider}; an approval tool only those granted it.",
  staffToolsNone: "No tool is offered.",
  staffToolsPolicy: "Policy",
  staffToolsPolicyDefault: "Every {@provider}",
  staffToolsPolicyApproval: "By grant",
  staffToolsWithdraw: "Withdraw",
  staffToolsOfferTitle: "Offer a tool",
  staffToolsOfferIntro: "The tools the workspace operator can run.",
  staffToolsName: "Tool",
  staffToolsPick: "Pick a tool",
  staffToolsOffer: "Offer tool",

  staffFilesTitle: "Platform files",
  staffFilesIntro:
    "Instructions and skills every {@provider}'s agent gets, before the {@provider}'s own files.",

  staffConnectorsTitle: "Platform connectors",
  staffConnectorsIntro:
    "Connect once so every {@team} of every {@provider} can use it without connecting its own.",
  staffConnectorsAudience: "every {@team} of every {@provider}",
  staffConnectorsNotShared: "Not shared",
  staffConnectorsShared: "Shared with every {@team}",
  staffConnectorsSharedAs: "Shared with every {@team}, acting as {account}",
  staffConnectorsWarningOAuth:
    "Every {@team} of every {@provider} will act as the {name} account you sign in with and see the same {name} data. A {@provider}, {@team} or user with its own connection uses that instead.",
  staffConnectorsWarningCredentials:
    "Every {@team} of every {@provider} will use these {name} credentials and see the same {name} data. A {@provider}, {@team} or user with its own connection uses that instead.",
  staffConnectorsAcknowledge:
    "I understand every {@team} of every {@provider} will share this connection and its data.",

  staffListTitle: "Staff",
  staffListMembers: "Platform staff",
  staffListIntro:
    "Staff manage every {@provider}, the tool catalog, platform files and connectors, and this list.",
  staffListGrantedBy: "granted by {by}, {when}",
  staffListRevoke: "Revoke",
  staffListConfirmRevoke: "Confirm revoke",
  staffListGrantTitle: "Grant staff",
  staffListEmail: "Email",
  staffListGrant: "Grant",
};
