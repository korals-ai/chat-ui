// Every key starts with "settings" (tests/i18n.test.ts checks it).
export const en = {
  settingsTitle: "Settings",
  settingsBackToApp: "Back to app",
  settingsSignedInAs: "Signed in as {email}",
  settingsSignedInAsCompany: "Signed in as {email} · {company}",
  settingsNoCompany: "Join or create a company to manage your {@team}.",
  settingsSectionsNav: "Settings sections",
  settingsNavProvider: "{@Provider}",
  settingsYourTeamFallback: "your {@team}",
  settingsTeamScope: "your company",
  settingsTeamDescriptionAdmin:
    "Everyone in your company. Change a role or remove a member.",
  settingsTeamDescription: "Everyone in your company.",
  settingsPendingInvitesTitle: "Pending invites",
  settingsProviderScope: "this {@provider}",
  settingsProviderDescription:
    "Your {@provider}'s persona, skill files, and white-label brand — applies to every tenant using it.",

  settingsSave: "Save",
  settingsSaving: "Saving…",
  settingsCancel: "Cancel",
  settingsRemove: "Remove",
  settingsGenericError: "Something went wrong. Please try again.",

  settingsCliMacLinux: "macOS or Linux",
  settingsCliWindows: "Windows (PowerShell)",
  settingsCliCopyCommand: "Copy the {label} command",

  settingsCompanyNameTitle: "Company name",
  settingsCompanyNamePlaceholder: "e.g. Acme Inc.",
  settingsCompanyNameSaveFailed: "Couldn't save that name. Please try again.",
  settingsCompanyNameNotSet: "Not set",
  settingsCompanyRename: "Rename",
  settingsCompanySetName: "Set name",

  settingsInvitesLoading: "Loading invites…",
  settingsInvitesLoadFailed: "Couldn't load pending invites. Please refresh.",
  settingsInvitesNone: "No pending invites.",
  settingsInviteRevokeFailed: "Couldn't revoke that invite. Please try again.",
  settingsInvitedAsAdmin: "Invited as admin",
  settingsInvitedAsMember: "Invited as member",
  settingsInvitedAs: "Invited as {role}",
  settingsInviteExpired: "expired",
  settingsInviteRevoke: "Revoke",

  settingsTeamLoading: "Loading {@team}…",
  settingsTeamLoadFailed: "Couldn't load your {@team}. Please refresh.",
  settingsTeamYouSuffix: "(you)",
  settingsTeamRoleFor: "Role for {name}",
  settingsRoleAdmin: "Admin",
  settingsRoleMember: "Member",
  settingsTeamRemoveTitle: "Remove {name}?",
  settingsTeamMemberFallback: "member",
  settingsTeamRemoveDescription:
    "They lose access to this company immediately. {@Team} chats stay visible to your company; their private chats remain on the {@workspace} but become inaccessible. You can re-invite them later.",
  settingsTeamRemoveFailed: "Couldn't remove this member. Please try again.",
  settingsTeamRemoving: "Removing…",

  settingsWorkspaceRestartTitle: "{@Workspace} restart",
  settingsWorkspaceRestartOutOfMemoryLimit:
    "The {@workspace} restarted on {when} because it ran out of memory (limit {limit}). Open chats were interrupted.",
  settingsWorkspaceRestartOutOfMemory:
    "The {@workspace} restarted on {when} because it ran out of memory. Open chats were interrupted.",
  settingsWorkspaceRestartCrashed:
    "The {@workspace} restarted on {when} because it stopped unexpectedly (exit code {code}). Open chats were interrupted.",
  settingsWorkspaceRestartGiB: "{n} GiB",
  settingsWorkspaceRestartMiB: "{n} MiB",

  settingsConnectorNotNow: "Not now",
  settingsConnectorDisconnect: "Disconnect",
  settingsConnectorDisconnecting: "Disconnecting…",
  settingsConnectorGoogleAccount: "Google account",
  settingsConnectorOptional: "(optional)",
  settingsConnectorKeepSaved: "(leave blank to keep the saved one)",
  settingsConnectorShareWithEveryone: "Share with everyone in {team}",
  settingsConnectorSaveForEveryone: "Save for everyone in {team}",
  settingsConnectorTenantHelp:
    "{@Teammates} without their own connection use this one.",
  settingsConnectorTenantOAuthWarning:
    "Everyone in {team} will act as the {name} account you sign in with — its name shows on every record they create. If you're connected personally, your own connection switches to that account too.",
  settingsConnectorHideSetup: "Hide setup steps",
  settingsConnectorHowToConnect: "How do I connect {name}?",
  settingsConnectorZohoRegion: "Zoho account region",
  settingsConnectorZohoRegionHelp:
    "Must match where your Zoho account was created, or the connection fails to authorize.",
  settingsConnectorWaitingFor: "Waiting for {name}…",
  settingsConnectorConnectForEveryone: "Connect {name} for everyone",
  settingsConnectorConnect: "Connect {name}",
  settingsConnectorReconnect: "Reconnect {name}",
  settingsConnectorConnectFor: "Connect {name} for {audience}",
  settingsConnectorReconnectFor: "Reconnect {name} for {audience}",
  settingsConnectorSaveOptions: "Save options",
  settingsConnectorSaveFor: "Save {name} for {audience}",
  settingsConnectorUpdateFor: "Update {name} for {audience}",
  settingsConnectorUpdate: "Update {name}",

  settingsConnectorAppliesNotice:
    "Saved — your active chats apply this within a few seconds. If you just saw an error, retry your last request.",
  settingsConnectorTenantAppliesNotice:
    "Saved for the {@team} — {@teammates}' active chats apply this within a few seconds.",
  settingsConnectorScopeYours: "Yours",
  settingsConnectorScopeTenant: "Tenant",
  settingsConnectorScopeProvider: "{@Provider}",
  settingsConnectorScopePlatform: "Platform",
  settingsConnectorTeamConnection: "{@Team} connection",
  settingsConnectorProviderConnection: "{@Provider} connection",
  settingsConnectorPlatformConnection: "Platform connection",
  settingsConnectorUsingPersonal:
    "Using your personal credential — a tenant one exists.",
  settingsConnectorUsingTeam:
    "Using your {@team}'s connection. Connect your own to act as yourself.",
  settingsConnectorUsingTeamAs:
    "Using your {@team}'s connection — the assistant acts as {account}. Connect your own to act as yourself.",
  settingsConnectorUsingProvider:
    "Using your {@provider}'s connection. Connect your own to act as yourself.",
  settingsConnectorUsingProviderAs:
    "Using your {@provider}'s connection — the assistant acts as {account}. Connect your own to act as yourself.",
  settingsConnectorUsingPlatform:
    "Using the platform's connection. Connect your own to act as yourself.",
  settingsConnectorUsingPlatformAs:
    "Using the platform's connection — the assistant acts as {account}. Connect your own to act as yourself.",
  settingsConnectorNotConnected: "Not connected",
  settingsConnectorConnected: "Connected",
  settingsConnectorConnectedReadWrite: "Connected · read & write",
  settingsConnectorConnectedReadOnly: "Connected · read-only",
  settingsConnectorCollapse: "Collapse {name}",
  settingsConnectorExpand: "Expand {name}",
  settingsConnectorSummary:
    "Connect your {name} so the assistant can work with it in chat — as you.",
  settingsConnectorIntro:
    "Connect your {name} so the assistant can work with it in chat — as you, limited to what your own login can do.",
  settingsConnectorsLoading: "Loading connectors…",
  settingsConnectorsLoadFailed: "Couldn't load connectors. Please refresh.",
  settingsConnectorsLoadFailedShort: "Couldn't load connectors.",

  settingsPortalsAppliesNotice:
    "Saved — active chats apply this within a few seconds.",
  settingsPortalsNone: "No portals yet",
  settingsPortalsCount_one: "{n} portal",
  settingsPortalsCount_other: "{n} portals",
  settingsPortalsCollapse: "Collapse co-browsing",
  settingsPortalsExpand: "Expand co-browsing",
  settingsPortalsTitle: "Co-browsing — portal logins",
  settingsPortalsSummary:
    "A shared browser the assistant can sign in to sites with, on your behalf.",
  settingsPortalsIntro:
    "The assistant can open web pages and work portals in a shared browser you both control, shown live in the {@workspace} — this is on for your whole {@team}. Add as many portal logins as you need so it can sign in to a site on your behalf; passwords are stored encrypted and never shown to the assistant.",
  settingsPortalUserAtUrl: "{username} · {url}",
  settingsPortalIdPlaceholder: "portal id (e.g. acme-portal)",
  settingsPortalLoginUrlPlaceholder: "https://portal.example.com/login",
  settingsPortalUsernamePlaceholder: "username",
  settingsPortalPasswordPlaceholder: "password",
  settingsPortalPasswordKeepPlaceholder: "password (leave empty to keep it)",
  settingsPortalPasswordNewSitePlaceholder:
    "password (needed: the login site changed)",
  settingsPortalEdit: "Edit",
  settingsPortalEditLabel: "Edit {portal}",
  settingsPortalAdd: "Add portal login",

  settingsProviderNotShared: "Not shared",
  settingsProviderSharedAll: "Shared with all tenants",
  settingsProviderSharedAllAs: "Shared with all tenants · acts as {account}",
  settingsProviderShareWarningOAuth:
    "Every tenant of your {@provider} will act as the {name} account you sign in with and see the same {name} data — records one tenant creates are visible to every other. A tenant or user with its own connection uses that instead.",
  settingsProviderShareWarningCredentials:
    "Every tenant of your {@provider} will use these {name} credentials and see the same {name} data — records one tenant creates are visible to every other. A tenant or user with its own connection uses that instead.",
  settingsProviderShareAcknowledge:
    "I understand every tenant will share this connection and its data.",
  settingsProviderAudienceAllTenants: "all tenants",
  settingsProviderStopSharing: "Stop sharing",
  settingsProviderConnectorsTitle: "Connectors shared with all tenants",
  settingsProviderConnectorsIntro:
    "Connect once so every tenant of your {@provider} can use it without connecting their own.",
  settingsProviderConnectorsNone: "No connector is available to share.",

  settingsTenantConnectorOwnedBy: "Owned by {owner}",
  settingsTenantConnectorOwnedByActsAs: "Owned by {owner} · acts as {account}",
  settingsTenantConnectorEnabled: "Enabled",
  settingsTenantConnectorDisabled: "Disabled",
  settingsTenantConnectorDisable: "Disable",
  settingsTenantConnectorDisabling: "Disabling…",
  settingsTenantConnectorTakeOver: "Take over",
  settingsTenantConnectorTakingOver: "Taking over…",
  settingsTenantConnectorsNone: "None yet",
  settingsTenantConnectorsCount_one: "{n} connection",
  settingsTenantConnectorsCount_other: "{n} connections",
  settingsTenantConnectorsCollapse: "Collapse {@team} connections",
  settingsTenantConnectorsExpand: "Expand {@team} connections",
  settingsTenantConnectorsTitle: "{@Team} connections",
  settingsTenantConnectorsSummary:
    "Connections an admin saved for everyone on the {@team}.",
  settingsTenantConnectorsIntroAdmin:
    "Connections saved for the whole {@team}. They don't power chats yet — disable one or take over ownership below.",
  settingsTenantConnectorsIntro:
    "Connections an admin saved for the whole {@team}. They don't power chats yet; only an admin can change these.",
  settingsTenantConnectorsEmpty: "No {@team}-wide connections yet.",

  settingsBackToWorkspace: "Back to {@workspace}",
  settingsBillingCancelled:
    "This account has been cancelled. Contact support to reopen it.",
  settingsBillingPreparingForm: "Preparing payment form…",
  settingsBillingPrepareFailed: "Couldn't prepare the payment form.",
  settingsBillingUnknownError: "Unknown error",
  settingsBillingTryAgain: "Try again",
  settingsBillingAddPaymentMethod: "Add a payment method",
  settingsBillingAddPaymentMethodIntro:
    "You'll be charged once a month for the AI usage your {@team} accrues. Your card is saved with our payment {@provider}; we never see the number.",
  settingsBillingCardSaveFailed: "Card couldn't be saved.",
  settingsBillingSlowTitle: "This is taking longer than expected",
  settingsBillingSlowBody:
    "Your card was accepted, but we haven't heard back from our payment {@provider} yet. Refreshing the page usually picks up the confirmation — if it still doesn't, contact support and we'll sort it out.",
  settingsBillingRefresh: "Refresh",
  settingsBillingSavingCard: "Saving card…",
  settingsBillingWaitingConfirmation:
    "Waiting for confirmation from our payment {@provider}. This usually takes a couple of seconds.",
  settingsBillingSaveCard: "Save card",
  settingsBillingNoPortalUrl: "No portal URL returned.",
  settingsBillingPortalFailed: "Couldn't open billing portal.",
  settingsBillingAllSet: "You're all set.",
  settingsBillingCardOnFile:
    "Your card is on file. You'll be charged at the end of each month for your {@team}'s AI usage.",
  settingsBillingOpening: "Opening…",
  settingsBillingManage: "Manage billing",
  settingsBillingAdminOnlyTitle: "Billing is managed by your {@team} admin.",
  settingsBillingAdminOnlyPrepaid:
    "Ask an admin on your {@team} to top up the {@team}'s credit.",
  settingsBillingAdminOnlyCard:
    "Ask an admin on your {@team} to add or update the payment card.",
  settingsServicePausedTitle: "This service is temporarily unavailable",
  settingsServicePausedBody:
    "The provider needs to top up before anyone can start new work. Your chats and files stay available, and nothing you or your {@team} can buy here fixes this.",
  settingsServicePausedProviderLink: "Open your provider balance",

  settingsCreditTitle: "Credit",
  settingsCreditDialogDescription:
    "AI usage is paid from this prepaid balance.",
  settingsCreditAskAdmin: "Ask a {@team} admin to add credit.",
  settingsCreditPaymentConfirming:
    "Thanks — your payment is being confirmed. The new credit will show below within a minute.",
  settingsTopupOrderCredited: "Payment received — the credit has been added.",
  settingsTopupOrderWaiting:
    "Your payment is being confirmed. This page updates on its own.",
  settingsTopupOrderFailed:
    "The payment did not go through. You have not been charged; if money left your account, it is returned.",
  settingsTopupOrderNeedsAttention:
    "Your payment is being checked by our team. The credit is added once it is confirmed.",
  settingsCreditTopupCancelled: "Top-up cancelled. You haven't been charged.",
  settingsCreditLow: "Credit is running low.",
  settingsCreditEmpty: "Credit has run out — new messages need a top-up.",
  settingsCreditNegative:
    "Credit is below zero — new messages need a top-up that brings it above zero.",
  settingsCreditRemaining: "Remaining credit",
  settingsCreditRecentActivity: "Recent activity",
  settingsCreditEntryLine: "{label} · {date}",
  settingsTopupNoPaymentPage: "No payment page returned.",
  settingsTopupStartFailed: "Could not start the payment.",
  settingsTopupAmountGroup: "Top-up amount",
  settingsTopupOtherAmount: "Other amount",
  settingsTopupAmountLabel: "Amount in {currency} ({min} to {max})",
  settingsTopupAmountInput: "Amount in {currency}",
  settingsTopupAmountOutOfRange: "Enter an amount between {min} and {max}.",
  settingsTopupOpening: "Opening payment page…",
  settingsTopupButtonAmount: "Top up {amount}",
  settingsTopupButton: "Top up",
  settingsTopupFootnote:
    "You'll pay on a secure page from our payment {@provider}. Credit appears here within a minute of payment.",
  settingsTopupProviderPageFootnote:
    "You'll buy credit on {name}'s payment page and come back here. It appears once the payment is confirmed.",
  settingsCreditEntryUsage: "AI usage",
  settingsCreditEntryCompute: "Compute",
  settingsCreditEntryDisputed: "Payment disputed",
  settingsCreditEntryDisputeWon: "Dispute resolved — credit restored",
  settingsCreditEntryTopup: "Top-up",
  settingsCreditEntryTopupRefunded: "Top-up refunded",
  settingsCreditEntryPaymentReceived: "Payment received",
  settingsCreditEntryPaymentReversed: "Payment reversed",
  settingsCreditEntryGiftFrom: "Credit from {name}",
  settingsCreditEntryGiftFromRemoved: "Credit from {name} removed",
  settingsCreditEntryBonus: "Bonus credit",
  settingsCreditEntryBonusRemoved: "Bonus credit removed",
  settingsProviderAppsTitle: "Apps",
  settingsProviderAppsIntro:
    "What your {@teams}' apps may do. An app's address carries its {@team}'s name and yours.",
  settingsProviderAppsLoading: "Loading app settings…",
  settingsProviderAppsLoadFailed: "Couldn't load the app settings.",
  settingsProviderAppsPublicLabel: "Allow public apps",
  settingsProviderAppsPublicHint:
    "Off: every app is private to its {@team}. On: a {@team} may let anyone with the address open an app.",
  settingsProviderAppsMaxLabel: "Apps per {@team}",
  settingsProviderAppsMaxInvalid: "Enter a whole number.",
  settingsProviderAppsSave: "Save",
  settingsProviderAppsSaved: "Saved.",
  settingsAddrNamesTitle: "Names",
  settingsAddrProviderNamesIntro:
    "Each name is an address of your {@provider}: the web app, sign-in and the API all answer there. The main name is the one invitations and new apps use.",
  settingsAddrTeamNamesIntro:
    "Your {@team}'s names go into its apps' addresses. The main name is the one new apps use.",
  settingsAddrNamesLoading: "Loading names…",
  settingsAddrNamesLoadFailed: "Couldn't load the names.",
  settingsAddrNameMain: "Main",
  settingsAddrNameMakeMain: "Make main",
  settingsAddrNameDelete: "Delete",
  settingsAddrNameAddLabel: "Add a name",
  settingsAddrNameAddPlaceholder: "acme",
  settingsAddrNameAdd: "Add",
  settingsAddrNameRule:
    "Lower-case letters, digits and hyphens, up to 63, not starting or ending with a hyphen.",
  settingsAddrNameAdded: "Added {name}.",
  settingsAddrNameDeleteTitle: "Delete {name}?",
  settingsAddrNameDeleteInUse:
    "These app addresses use {name}. Deleting the name deletes them too; their apps keep their other addresses.",
  settingsAddrNameDeleteConfirm: "Delete the name and these addresses",
  settingsAddrCancel: "Cancel",
  settingsAddrErrNameTaken: "That name is taken. Try another.",
  settingsAddrErrNameReserved: "That name is reserved. Try another.",
  settingsAddrErrNameInvalid:
    "Use lower-case letters, digits and hyphens, up to 63.",
  settingsAddrErrNameIsMain: "Make another name main first.",
  settingsAddrErrLastName: "This is the only name: add another first.",
  settingsAddrErrHostTaken: "Another app already answers at that address.",
  settingsAddrErrHostNotOwned:
    "That address is not under a domain you connected. Connect it first.",
  settingsAddrErrLastAddress: "This is the app's only address.",
  settingsAddrErrApex:
    "A bare domain like example.com can't point here with two records. Hand it over instead: one NS record, and every app under it works.",
  settingsAddrHandOverInstead: "Hand it over instead",
  settingsAddrDomainsTitle: "Your own domains",
  settingsAddrProviderDomainsIntro:
    "Use your own address for your {@provider}, or hand a domain over once and your {@teams}' apps get addresses under it.",
  settingsAddrTeamDomainsIntro:
    "Hand a domain over once and every app of your {@team} gets an address under it.",
  settingsAddrDomainsLoading: "Loading domains…",
  settingsAddrDomainsLoadFailed: "Couldn't load the domains.",
  settingsAddrDomainsEmpty: "No domain connected yet.",
  settingsAddrPurposeOrigin: "An address for your {@provider}",
  settingsAddrPurposeOriginHint:
    "Like cloud.example.com. You add two CNAME records.",
  settingsAddrPurposeHandover: "Hand over a domain for apps",
  settingsAddrPurposeHandoverHint:
    "Like apps.example.com (you add one NS record), or a whole domain (you set its name servers where you bought it).",
  settingsAddrPurposeAppsOnly: "A domain for apps only",
  settingsAddrPurposeAppsOnlyHint:
    "Like example.app: a domain of its own that no chat or sign-in page uses. Every app gets an address under it, which becomes its main address once it works. You set the domain's name servers where you bought it.",
  settingsAddrAppsOnlyTag: "Apps only",
  settingsAddrPurposeApp: "A domain for this app",
  settingsAddrPurposeAppHint:
    "Like shop.example.com. You add two CNAME records.",
  settingsAddrClaimHostLabel: "Domain",
  settingsAddrClaimHostPlaceholder: "cloud.example.com",
  settingsAddrClaimHostInvalid: "Enter a domain such as cloud.example.com.",
  settingsAddrClaim: "Connect",
  settingsAddrRemove: "Remove",
  settingsAddrRecordsTitle: "DNS records",
  settingsAddrRecordsHint:
    "The records this domain keeps once it is handed over (mail, other names). Add every record the domain has today before you change its name servers; anything missing stops answering then.",
  settingsAddrRecordSystem: "(set by the platform)",
  settingsAddrZoneRecordName: "Name (@ for the domain itself)",
  settingsAddrZoneRecordType: "Type",
  settingsAddrRecordValues: "Values",
  settingsAddrRecordValuesHint: "One value per line, e.g. 10 mx.example.com",
  settingsAddrRecordTtl: "TTL (seconds)",
  settingsAddrRecordAdd: "Add record",
  settingsAddrRecordEdit: "Edit",
  settingsAddrRecordSave: "Save",
  settingsAddrStatusConnected: "Connected",
  settingsAddrStatusWaiting: "Waiting for DNS…",
  settingsAddrStatusRemoving: "Removing…",
  settingsAddrStatusFailed: "Not connected: {reason}",
  settingsAddrRecordsIntro:
    "Add these records where {host}'s DNS is managed. It connects on its own once they answer; that can take a few minutes.",
  settingsAddrNameserversIntro:
    "If {host} is a domain you bought, replace its name servers with these where you bought it, then delete any DNS zone your registrar made for it there (it would keep answering some networks for up to two days). If it is a name under another domain, add one NS record for it pointing at these name servers, where that domain's DNS is managed.",
  settingsAddrNameserversPending: "The name servers appear here in a moment…",
  settingsAddrRecordName: "Name",
  settingsAddrRecordType: "Type",
  settingsAddrRecordValue: "Value",
  settingsAddrCopy: "Copy",
  settingsAddrCopied: "Copied",
  settingsAddrAppTitle: "Addresses",
  settingsAddrAppIntro:
    "Every address this app answers on. The main one is its link everywhere.",
  settingsAddrAppLoading: "Loading addresses…",
  settingsAddrAppLoadFailed: "Couldn't load the addresses.",
  settingsAddrAppAddLabel: "Add an address",
  settingsAddrAppAddHint:
    "Under a domain your {@team} handed over, or one connected for this app.",
  settingsAddrAppAddPlaceholder: "shop.apps.example.com",
  settingsAddrKindFlat: "Earlier address",
  settingsAddrKindDotted: "Standard",
  settingsAddrKindHandover: "Handed-over domain",
  settingsAddrKindOwn: "Own domain",
} as const;

export type SettingsKey = keyof typeof en;
