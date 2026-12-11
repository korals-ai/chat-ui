import type { SettingsKey } from "./en";

export const fa: Record<SettingsKey, string> = {
  settingsTitle: "تنظیمات",
  settingsBackToApp: "بازگشت به برنامه",
  settingsSignedInAs: "واردشده با {email}",
  settingsSignedInAsCompany: "واردشده با {email} · {company}",
  settingsNoCompany:
    "برای مدیریت {@team}، به یک شرکت بپیوندید یا شرکتی بسازید.",
  settingsSectionsNav: "بخش‌های تنظیمات",
  settingsNavProvider: "{@provider}",
  settingsYourTeamFallback: "{@team} شما",
  settingsTeamScope: "شرکت شما",
  settingsTeamDescriptionAdmin:
    "همهٔ افراد شرکت شما. نقش کسی را تغییر دهید یا عضوی را حذف کنید.",
  settingsTeamDescription: "همهٔ افراد شرکت شما.",
  settingsPendingInvitesTitle: "دعوت‌های در انتظار",
  settingsProviderScope: "این {@provider}",
  settingsProviderDescription:
    "پرسونا، فایل‌های مهارت و برند اختصاصی {@provider}ٔ شما — برای همهٔ مشتریانی که از آن استفاده می‌کنند اعمال می‌شود.",

  settingsSave: "ذخیره",
  settingsSaving: "در حال ذخیره…",
  settingsCancel: "انصراف",
  settingsRemove: "حذف",
  settingsGenericError: "مشکلی پیش آمد. لطفاً دوباره تلاش کنید.",

  settingsCliMacLinux: "macOS یا Linux",
  settingsCliWindows: "Windows (PowerShell)",
  settingsCliCopyCommand: "کپی فرمان {label}",

  settingsCompanyNameTitle: "نام شرکت",
  settingsCompanyNamePlaceholder: "مثلاً شرکت آکمه",
  settingsCompanyNameSaveFailed: "این نام ذخیره نشد. لطفاً دوباره تلاش کنید.",
  settingsCompanyNameNotSet: "تعیین نشده",
  settingsCompanyRename: "تغییر نام",
  settingsCompanySetName: "تعیین نام",

  settingsInvitesLoading: "در حال بارگذاری دعوت‌ها…",
  settingsInvitesLoadFailed:
    "دعوت‌های در انتظار بارگذاری نشد. لطفاً صفحه را دوباره بارگذاری کنید.",
  settingsInvitesNone: "دعوت در انتظاری وجود ندارد.",
  settingsInviteRevokeFailed: "این دعوت لغو نشد. لطفاً دوباره تلاش کنید.",
  settingsInvitedAsAdmin: "دعوت‌شده به‌عنوان مدیر",
  settingsInvitedAsMember: "دعوت‌شده به‌عنوان عضو",
  settingsInvitedAs: "دعوت‌شده به‌عنوان {role}",
  settingsInviteExpired: "منقضی‌شده",
  settingsInviteRevoke: "لغو دعوت",

  settingsTeamLoading: "در حال بارگذاری {@team}…",
  settingsTeamLoadFailed:
    "{@team} شما بارگذاری نشد. لطفاً صفحه را دوباره بارگذاری کنید.",
  settingsTeamYouSuffix: "(شما)",
  settingsTeamRoleFor: "نقش {name}",
  settingsRoleAdmin: "مدیر",
  settingsRoleMember: "عضو",
  settingsTeamRemoveTitle: "{name} حذف شود؟",
  settingsTeamMemberFallback: "این عضو",
  settingsTeamRemoveDescription:
    "دسترسی او به این شرکت بی‌درنگ قطع می‌شود. گفتگوهای {@team}ی برای شرکت شما قابل مشاهده می‌مانند؛ گفتگوهای خصوصی او در {@workspace}ی می‌مانند اما دیگر در دسترس نیستند. بعداً می‌توانید دوباره او را دعوت کنید.",
  settingsTeamRemoveFailed: "این عضو حذف نشد. لطفاً دوباره تلاش کنید.",
  settingsTeamRemoving: "در حال حذف…",

  settingsWorkspaceRestartTitle: "راه‌اندازی دوبارهٔ {@workspace}",
  settingsWorkspaceRestartOutOfMemoryLimit:
    "{@workspace} در {when} دوباره راه‌اندازی شد، چون حافظه‌اش پر شد (سقف {limit}). گفتگوهای باز قطع شدند.",
  settingsWorkspaceRestartOutOfMemory:
    "{@workspace} در {when} دوباره راه‌اندازی شد، چون حافظه‌اش پر شد. گفتگوهای باز قطع شدند.",
  settingsWorkspaceRestartCrashed:
    "{@workspace} در {when} دوباره راه‌اندازی شد، چون به‌طور غیرمنتظره متوقف شد (کد خروج {code}). گفتگوهای باز قطع شدند.",
  settingsWorkspaceRestartGiB: "{n} گیگابایت",
  settingsWorkspaceRestartMiB: "{n} مگابایت",

  settingsConnectorNotNow: "فعلاً نه",
  settingsConnectorDisconnect: "قطع اتصال",
  settingsConnectorDisconnecting: "در حال قطع اتصال…",
  settingsConnectorGoogleAccount: "حساب Google",
  settingsConnectorOptional: "(اختیاری)",
  settingsConnectorKeepSaved: "(برای نگه داشتن مقدار ذخیره‌شده خالی بگذارید)",
  settingsConnectorShareWithEveryone: "اشتراک با همهٔ افراد {team}",
  settingsConnectorSaveForEveryone: "ذخیره برای همهٔ افراد {team}",
  settingsConnectorTenantHelp:
    "{@teammates}یی که اتصال خودشان را ندارند از این اتصال استفاده می‌کنند.",
  settingsConnectorTenantOAuthWarning:
    "همهٔ افراد {team} با همان حسابی که در {name} با آن وارد می‌شوید کار خواهند کرد — نام آن روی هر رکوردی که بسازند نمایش داده می‌شود. اگر خودتان هم شخصاً وصل هستید، اتصال شخصی‌تان نیز به همان حساب تغییر می‌کند.",
  settingsConnectorHideSetup: "پنهان کردن مراحل راه‌اندازی",
  settingsConnectorHowToConnect: "چگونه {name} را وصل کنم؟",
  settingsConnectorZohoRegion: "منطقهٔ حساب Zoho",
  settingsConnectorZohoRegionHelp:
    "باید با جایی که حساب Zoho شما ساخته شده یکی باشد، وگرنه اجازهٔ اتصال داده نمی‌شود.",
  settingsConnectorWaitingFor: "در انتظار {name}…",
  settingsConnectorConnectForEveryone: "اتصال {name} برای همه",
  settingsConnectorConnect: "اتصال {name}",
  settingsConnectorReconnect: "اتصال دوبارهٔ {name}",
  settingsConnectorConnectFor: "اتصال {name} برای {audience}",
  settingsConnectorReconnectFor: "اتصال دوبارهٔ {name} برای {audience}",
  settingsConnectorSaveOptions: "ذخیرهٔ گزینه‌ها",
  settingsConnectorSaveFor: "ذخیرهٔ {name} برای {audience}",
  settingsConnectorUpdateFor: "به‌روزرسانی {name} برای {audience}",
  settingsConnectorUpdate: "به‌روزرسانی {name}",

  settingsConnectorAppliesNotice:
    "ذخیره شد — گفتگوهای فعال شما ظرف چند ثانیه آن را اعمال می‌کنند. اگر همین حالا خطایی دیدید، آخرین درخواستتان را دوباره بفرستید.",
  settingsConnectorTenantAppliesNotice:
    "برای {@team} ذخیره شد — گفتگوهای فعال {@teammates} ظرف چند ثانیه آن را اعمال می‌کنند.",
  settingsConnectorScopeYours: "مال شما",
  settingsConnectorScopeTenant: "{@team}",
  settingsConnectorScopeProvider: "{@provider}",
  settingsConnectorScopePlatform: "پلتفرم",
  settingsConnectorTeamConnection: "اتصال {@team}",
  settingsConnectorProviderConnection: "اتصال {@provider}",
  settingsConnectorPlatformConnection: "اتصال پلتفرم",
  settingsConnectorUsingPersonal:
    "از اطلاعات ورود شخصی شما استفاده می‌شود — یک اتصال {@team}ی هم وجود دارد.",
  settingsConnectorUsingTeam:
    "از اتصال {@team} شما استفاده می‌شود. برای اینکه به‌نام خودتان کار شود، اتصال خودتان را وصل کنید.",
  settingsConnectorUsingTeamAs:
    "از اتصال {@team} شما استفاده می‌شود — دستیار به‌عنوان {account} کار می‌کند. برای اینکه به‌نام خودتان کار شود، اتصال خودتان را وصل کنید.",
  settingsConnectorUsingProvider:
    "از اتصال {@provider}ٔ شما استفاده می‌شود. برای اینکه به‌نام خودتان کار شود، اتصال خودتان را وصل کنید.",
  settingsConnectorUsingProviderAs:
    "از اتصال {@provider}ٔ شما استفاده می‌شود — دستیار به‌عنوان {account} کار می‌کند. برای اینکه به‌نام خودتان کار شود، اتصال خودتان را وصل کنید.",
  settingsConnectorUsingPlatform:
    "از اتصال پلتفرم استفاده می‌شود. برای اینکه به‌نام خودتان کار شود، اتصال خودتان را وصل کنید.",
  settingsConnectorUsingPlatformAs:
    "از اتصال پلتفرم استفاده می‌شود — دستیار به‌عنوان {account} کار می‌کند. برای اینکه به‌نام خودتان کار شود، اتصال خودتان را وصل کنید.",
  settingsConnectorNotConnected: "وصل نیست",
  settingsConnectorConnected: "وصل است",
  settingsConnectorConnectedReadWrite: "وصل است · خواندن و نوشتن",
  settingsConnectorConnectedReadOnly: "وصل است · فقط خواندنی",
  settingsConnectorCollapse: "بستن {name}",
  settingsConnectorExpand: "باز کردن {name}",
  settingsConnectorSummary:
    "{name} خود را وصل کنید تا دستیار بتواند در گفتگو با آن کار کند — به‌نام شما.",
  settingsConnectorIntro:
    "{name} خود را وصل کنید تا دستیار بتواند در گفتگو با آن کار کند — به‌نام شما و فقط در حد دسترسی حساب خودتان.",
  settingsConnectorsLoading: "در حال بارگذاری اتصال‌دهنده‌ها…",
  settingsConnectorsLoadFailed:
    "اتصال‌دهنده‌ها بارگذاری نشدند. لطفاً صفحه را دوباره بارگذاری کنید.",
  settingsConnectorsLoadFailedShort: "اتصال‌دهنده‌ها بارگذاری نشدند.",

  settingsPortalsAppliesNotice:
    "ذخیره شد — گفتگوهای فعال ظرف چند ثانیه آن را اعمال می‌کنند.",
  settingsPortalsNone: "هنوز پورتالی نیست",
  settingsPortalsCount_one: "{n} پورتال",
  settingsPortalsCount_other: "{n} پورتال",
  settingsPortalsCollapse: "بستن مرور مشترک",
  settingsPortalsExpand: "باز کردن مرور مشترک",
  settingsPortalsTitle: "مرور مشترک — ورود به پورتال‌ها",
  settingsPortalsSummary:
    "مرورگری مشترک که دستیار می‌تواند با آن از طرف شما وارد سایت‌ها شود.",
  settingsPortalsIntro:
    "دستیار می‌تواند صفحه‌های وب و پورتال‌های کاری را در مرورگری مشترک باز کند که هر دوی شما کنترلش می‌کنید و زنده در {@workspace}ی نمایش داده می‌شود — این امکان برای کل {@team} شما فعال است. هر تعداد اطلاعات ورود پورتال که لازم دارید اضافه کنید تا دستیار بتواند از طرف شما وارد سایت شود؛ گذرواژه‌ها رمزنگاری‌شده ذخیره می‌شوند و هرگز به دستیار نشان داده نمی‌شوند.",
  settingsPortalUserAtUrl: "{username} · {url}",
  settingsPortalIdPlaceholder: "شناسهٔ پورتال (مثلاً acme-portal)",
  settingsPortalLoginUrlPlaceholder: "https://portal.example.com/login",
  settingsPortalUsernamePlaceholder: "نام کاربری",
  settingsPortalPasswordPlaceholder: "گذرواژه",
  settingsPortalPasswordKeepPlaceholder:
    "گذرواژه (برای نگه‌داشتن، خالی بگذارید)",
  settingsPortalPasswordNewSitePlaceholder:
    "گذرواژه (لازم است: سایت ورود عوض شده)",
  settingsPortalEdit: "ویرایش",
  settingsPortalEditLabel: "ویرایش {portal}",
  settingsPortalAdd: "افزودن ورود پورتال",

  settingsProviderNotShared: "به اشتراک گذاشته نشده",
  settingsProviderSharedAll: "مشترک با همهٔ مشتریان",
  settingsProviderSharedAllAs:
    "مشترک با همهٔ مشتریان · به‌عنوان {account} کار می‌کند",
  settingsProviderShareWarningOAuth:
    "همهٔ مشتریان {@provider}ٔ شما با همان حساب {name} که با آن وارد می‌شوید کار خواهند کرد و داده‌های یکسانی از {name} می‌بینند — رکوردهایی که یک مشتری می‌سازد برای همهٔ دیگران قابل مشاهده است. مشتری یا کاربری که اتصال خودش را دارد از همان استفاده می‌کند.",
  settingsProviderShareWarningCredentials:
    "همهٔ مشتریان {@provider}ٔ شما از این اطلاعات ورود {name} استفاده خواهند کرد و داده‌های یکسانی از {name} می‌بینند — رکوردهایی که یک مشتری می‌سازد برای همهٔ دیگران قابل مشاهده است. مشتری یا کاربری که اتصال خودش را دارد از همان استفاده می‌کند.",
  settingsProviderShareAcknowledge:
    "می‌دانم که همهٔ مشتریان در این اتصال و داده‌هایش شریک خواهند بود.",
  settingsProviderAudienceAllTenants: "همهٔ مشتریان",
  settingsProviderStopSharing: "توقف اشتراک",
  settingsProviderConnectorsTitle: "اتصال‌دهنده‌های مشترک با همهٔ مشتریان",
  settingsProviderConnectorsIntro:
    "یک بار وصل کنید تا همهٔ مشتریان {@provider}ٔ شما بدون وصل کردن اتصال خودشان از آن استفاده کنند.",
  settingsProviderConnectorsNone:
    "هیچ اتصال‌دهنده‌ای برای اشتراک‌گذاری در دسترس نیست.",

  settingsTenantConnectorOwnedBy: "متعلق به {owner}",
  settingsTenantConnectorOwnedByActsAs:
    "متعلق به {owner} · به‌عنوان {account} کار می‌کند",
  settingsTenantConnectorEnabled: "فعال",
  settingsTenantConnectorDisabled: "غیرفعال",
  settingsTenantConnectorDisable: "غیرفعال کردن",
  settingsTenantConnectorDisabling: "در حال غیرفعال کردن…",
  settingsTenantConnectorTakeOver: "در اختیار گرفتن",
  settingsTenantConnectorTakingOver: "در حال در اختیار گرفتن…",
  settingsTenantConnectorsNone: "هنوز اتصالی نیست",
  settingsTenantConnectorsCount_one: "{n} اتصال",
  settingsTenantConnectorsCount_other: "{n} اتصال",
  settingsTenantConnectorsCollapse: "بستن اتصال‌های {@team}",
  settingsTenantConnectorsExpand: "باز کردن اتصال‌های {@team}",
  settingsTenantConnectorsTitle: "اتصال‌های {@team}",
  settingsTenantConnectorsSummary:
    "اتصال‌هایی که یک مدیر برای همهٔ اعضای {@team} ذخیره کرده است.",
  settingsTenantConnectorsIntroAdmin:
    "اتصال‌هایی که برای کل {@team} ذخیره شده‌اند. هنوز در گفتگوها به کار نمی‌روند — می‌توانید در پایین یکی را غیرفعال کنید یا مالکیتش را در اختیار بگیرید.",
  settingsTenantConnectorsIntro:
    "اتصال‌هایی که یک مدیر برای کل {@team} ذخیره کرده است. هنوز در گفتگوها به کار نمی‌روند؛ فقط مدیر می‌تواند آن‌ها را تغییر دهد.",
  settingsTenantConnectorsEmpty: "هنوز اتصالی برای کل {@team} وجود ندارد.",

  settingsBackToWorkspace: "بازگشت به {@workspace}ی",
  settingsBillingCancelled:
    "این حساب لغو شده است. برای فعال‌سازی دوباره با پشتیبانی تماس بگیرید.",
  settingsBillingPreparingForm: "در حال آماده‌سازی فرم پرداخت…",
  settingsBillingPrepareFailed: "فرم پرداخت آماده نشد.",
  settingsBillingUnknownError: "خطای ناشناخته",
  settingsBillingTryAgain: "تلاش دوباره",
  settingsBillingAddPaymentMethod: "افزودن روش پرداخت",
  settingsBillingAddPaymentMethodIntro:
    "هزینهٔ استفادهٔ {@team} شما از هوش مصنوعی ماهی یک بار دریافت می‌شود. کارت شما نزد شرکت پرداخت ما ذخیره می‌شود؛ ما هرگز شمارهٔ آن را نمی‌بینیم.",
  settingsBillingCardSaveFailed: "کارت ذخیره نشد.",
  settingsBillingSlowTitle: "این کار بیشتر از حد انتظار طول کشیده است",
  settingsBillingSlowBody:
    "کارت شما پذیرفته شد، اما هنوز پاسخی از شرکت پرداخت دریافت نکرده‌ایم. معمولاً با بارگذاری دوبارهٔ صفحه تأیید نمایش داده می‌شود — اگر باز هم نشد، با پشتیبانی تماس بگیرید تا مشکل را حل کنیم.",
  settingsBillingRefresh: "بارگذاری دوباره",
  settingsBillingSavingCard: "در حال ذخیرهٔ کارت…",
  settingsBillingWaitingConfirmation:
    "در انتظار تأیید از شرکت پرداخت. معمولاً چند ثانیه طول می‌کشد.",
  settingsBillingSaveCard: "ذخیرهٔ کارت",
  settingsBillingNoPortalUrl: "نشانی پورتال دریافت نشد.",
  settingsBillingPortalFailed: "پورتال صورت‌حساب باز نشد.",
  settingsBillingAllSet: "همه‌چیز آماده است.",
  settingsBillingCardOnFile:
    "کارت شما ثبت شده است. هزینهٔ استفادهٔ {@team}تان از هوش مصنوعی در پایان هر ماه دریافت می‌شود.",
  settingsBillingOpening: "در حال باز کردن…",
  settingsBillingManage: "مدیریت صورت‌حساب",
  settingsBillingAdminOnlyTitle: "صورت‌حساب را مدیر {@team} شما مدیریت می‌کند.",
  settingsBillingAdminOnlyPrepaid:
    "از یکی از مدیران {@team} بخواهید اعتبار {@team} را افزایش دهد.",
  settingsBillingAdminOnlyCard:
    "از یکی از مدیران {@team} بخواهید کارت پرداخت را اضافه یا به‌روزرسانی کند.",
  settingsServicePausedTitle: "این سرویس موقتاً در دسترس نیست",
  settingsServicePausedBody:
    "تا ارائه‌دهنده حساب خود را شارژ نکند، هیچ‌کس نمی‌تواند کار تازه‌ای شروع کند. گفتگوها و فایل‌های شما در دسترس می‌مانند و با خرید اعتبار در اینجا، نه شما و نه {@team} شما نمی‌توانید این را برطرف کنید.",
  settingsServicePausedProviderLink: "رفتن به موجودی ارائه‌دهنده",

  settingsCreditTitle: "اعتبار",
  settingsCreditDialogDescription:
    "هزینهٔ استفاده از هوش مصنوعی از این اعتبار پیش‌پرداخت کم می‌شود.",
  settingsCreditAskAdmin: "از یکی از مدیران {@team} بخواهید اعتبار اضافه کند.",
  settingsCreditPaymentConfirming:
    "سپاس — پرداخت شما در حال تأیید است. اعتبار جدید ظرف یک دقیقه در پایین نمایش داده می‌شود.",
  settingsTopupOrderCredited: "پرداخت دریافت شد — اعتبار اضافه شد.",
  settingsTopupOrderWaiting:
    "پرداخت شما در حال تأیید است. این صفحه خودکار به‌روز می‌شود.",
  settingsTopupOrderFailed:
    "پرداخت انجام نشد. مبلغی از شما کسر نشده است؛ اگر مبلغی از حساب شما برداشت شده، بازگردانده می‌شود.",
  settingsTopupOrderNeedsAttention:
    "پرداخت شما در حال بررسی توسط تیم ما است. اعتبار پس از تأیید اضافه می‌شود.",
  settingsCreditTopupCancelled:
    "افزایش اعتبار لغو شد. مبلغی از شما کسر نشده است.",
  settingsCreditLow: "اعتبار رو به پایان است.",
  settingsCreditEmpty:
    "اعتبار تمام شده است — برای پیام‌های جدید باید اعتبار را افزایش دهید.",
  settingsCreditNegative:
    "اعتبار منفی است — برای پیام‌های جدید باید اعتبار را به بیش از صفر برسانید.",
  settingsCreditRemaining: "اعتبار باقی‌مانده",
  settingsCreditRecentActivity: "فعالیت‌های اخیر",
  settingsCreditEntryLine: "{label} · {date}",
  settingsTopupNoPaymentPage: "صفحهٔ پرداخت دریافت نشد.",
  settingsTopupStartFailed: "پرداخت آغاز نشد.",
  settingsTopupAmountGroup: "مبلغ افزایش اعتبار",
  settingsTopupOtherAmount: "مبلغ دیگر",
  settingsTopupAmountLabel: "مبلغ به {currency} (از {min} تا {max})",
  settingsTopupAmountInput: "مبلغ به {currency}",
  settingsTopupAmountOutOfRange: "مبلغی بین {min} و {max} وارد کنید.",
  settingsTopupOpening: "در حال باز کردن صفحهٔ پرداخت…",
  settingsTopupButtonAmount: "افزایش اعتبار به مبلغ {amount}",
  settingsTopupButton: "افزایش اعتبار",
  settingsTopupFootnote:
    "پرداخت در صفحهٔ امن شرکت پرداخت انجام می‌شود. اعتبار ظرف یک دقیقه پس از پرداخت اینجا نمایش داده می‌شود.",
  settingsTopupProviderPageFootnote:
    "اعتبار را در صفحهٔ پرداخت {name} می‌خرید و به اینجا برمی‌گردید. پس از تأیید پرداخت، اعتبار اینجا نمایش داده می‌شود.",
  settingsCreditEntryUsage: "مصرف هوش مصنوعی",
  settingsCreditEntryCompute: "رایانش",
  settingsCreditEntryDisputed: "پرداخت مورد اعتراض است",
  settingsCreditEntryDisputeWon: "اعتراض حل شد — اعتبار برگشت",
  settingsCreditEntryTopup: "افزایش اعتبار",
  settingsCreditEntryTopupRefunded: "افزایش اعتبار بازپرداخت شد",
  settingsCreditEntryPaymentReceived: "پرداخت دریافت شد",
  settingsCreditEntryPaymentReversed: "پرداخت برگشت خورد",
  settingsCreditEntryGiftFrom: "اعتبار از طرف {name}",
  settingsCreditEntryGiftFromRemoved: "اعتبار از طرف {name} حذف شد",
  settingsCreditEntryBonus: "اعتبار هدیه",
  settingsCreditEntryBonusRemoved: "اعتبار هدیه حذف شد",
  settingsProviderAppsTitle: "برنامه‌ها",
  settingsProviderAppsIntro:
    "برنامه‌های {@teams}ی شما چه کارهایی می‌توانند بکنند. نشانی هر برنامه نام {@team}ش و نام شما را دارد.",
  settingsProviderAppsLoading: "در حال بارگذاری تنظیمات برنامه‌ها…",
  settingsProviderAppsLoadFailed: "تنظیمات برنامه‌ها بارگذاری نشد.",
  settingsProviderAppsPublicLabel: "اجازه برنامه عمومی",
  settingsProviderAppsPublicHint:
    "خاموش: هر برنامه برای {@team} خودش خصوصی است. روشن: یک {@team} می‌تواند اجازه دهد هر کسی با نشانی، برنامه را باز کند.",
  settingsProviderAppsMaxLabel: "تعداد برنامه برای هر {@team}",
  settingsProviderAppsMaxInvalid: "یک عدد صحیح وارد کنید.",
  settingsProviderAppsSave: "ذخیره",
  settingsProviderAppsSaved: "ذخیره شد.",
  settingsAddrNamesTitle: "نام‌ها",
  settingsAddrProviderNamesIntro:
    "هر نام یک نشانی {@provider} شماست: برنامه وب، ورود و API همه آنجا پاسخ می‌دهند. نام اصلی همان است که دعوت‌نامه‌ها و برنامه‌های تازه به کار می‌برند.",
  settingsAddrTeamNamesIntro:
    "نام‌های {@team} شما در نشانی برنامه‌هایش می‌آیند. نام اصلی همان است که برنامه‌های تازه به کار می‌برند.",
  settingsAddrNamesLoading: "در حال بارگذاری نام‌ها…",
  settingsAddrNamesLoadFailed: "نام‌ها بارگذاری نشدند.",
  settingsAddrNameMain: "اصلی",
  settingsAddrNameMakeMain: "اصلی کن",
  settingsAddrNameDelete: "حذف",
  settingsAddrNameAddLabel: "افزودن نام",
  settingsAddrNameAddPlaceholder: "acme",
  settingsAddrNameAdd: "افزودن",
  settingsAddrNameRule:
    "حروف کوچک لاتین، رقم و خط تیره، تا ۶۳ نویسه، بدون خط تیره در آغاز یا پایان.",
  settingsAddrNameAdded: "{name} افزوده شد.",
  settingsAddrNameDeleteTitle: "{name} حذف شود؟",
  settingsAddrNameDeleteInUse:
    "این نشانی‌های برنامه از {name} استفاده می‌کنند. با حذف نام، آن‌ها هم حذف می‌شوند؛ برنامه‌ها نشانی‌های دیگرشان را نگه می‌دارند.",
  settingsAddrNameDeleteConfirm: "حذف نام و این نشانی‌ها",
  settingsAddrCancel: "انصراف",
  settingsAddrErrNameTaken: "این نام گرفته شده است. نام دیگری امتحان کنید.",
  settingsAddrErrNameReserved: "این نام رزرو شده است. نام دیگری امتحان کنید.",
  settingsAddrErrNameInvalid:
    "از حروف کوچک لاتین، رقم و خط تیره استفاده کنید، تا ۶۳ نویسه.",
  settingsAddrErrNameIsMain: "اول نام دیگری را اصلی کنید.",
  settingsAddrErrLastName: "این تنها نام است: اول نام دیگری بیفزایید.",
  settingsAddrErrHostTaken: "برنامه دیگری روی این نشانی پاسخ می‌دهد.",
  settingsAddrErrHostNotOwned:
    "این نشانی زیر دامنه‌ای که وصل کرده‌اید نیست. اول آن را وصل کنید.",
  settingsAddrErrLastAddress: "این تنها نشانی برنامه است.",
  settingsAddrErrApex:
    "دامنه بدون پیشوندی مثل example.com را نمی‌شود با دو رکورد به اینجا وصل کرد. به جایش آن را واگذار کنید: یک رکورد NS، و همه برنامه‌های زیرش کار می‌کنند.",
  settingsAddrHandOverInstead: "به جایش واگذار کنید",
  settingsAddrDomainsTitle: "دامنه‌های خودتان",
  settingsAddrProviderDomainsIntro:
    "نشانی خودتان را برای {@provider} به کار ببرید، یا یک بار دامنه‌ای را واگذار کنید تا برنامه‌های {@teams}ی شما زیر آن نشانی بگیرند.",
  settingsAddrTeamDomainsIntro:
    "یک بار دامنه‌ای را واگذار کنید تا همه برنامه‌های {@team} شما زیر آن نشانی بگیرند.",
  settingsAddrDomainsLoading: "در حال بارگذاری دامنه‌ها…",
  settingsAddrDomainsLoadFailed: "دامنه‌ها بارگذاری نشدند.",
  settingsAddrDomainsEmpty: "هنوز دامنه‌ای وصل نشده است.",
  settingsAddrPurposeOrigin: "نشانی‌ای برای {@provider} شما",
  settingsAddrPurposeOriginHint:
    "مثل cloud.example.com. دو رکورد CNAME می‌افزایید.",
  settingsAddrPurposeHandover: "واگذاری دامنه برای برنامه‌ها",
  settingsAddrPurposeHandoverHint:
    "مثل apps.example.com (یک رکورد NS می‌افزایید) یا یک دامنه کامل (سرورهای نام آن را جایی که خریده‌اید تنظیم می‌کنید).",
  settingsAddrPurposeAppsOnly: "دامنه‌ای فقط برای برنامه‌ها",
  settingsAddrPurposeAppsOnlyHint:
    "مثل example.app: دامنه‌ای جدا که هیچ صفحه گفتگو یا ورودی از آن استفاده نمی‌کند. هر برنامه زیر آن نشانی می‌گیرد که وقتی کار کند نشانی اصلی آن می‌شود. سرورهای نام دامنه را جایی که آن را خریده‌اید تنظیم می‌کنید.",
  settingsAddrAppsOnlyTag: "فقط برنامه‌ها",
  settingsAddrPurposeApp: "دامنه‌ای برای این برنامه",
  settingsAddrPurposeAppHint:
    "مثل shop.example.com. دو رکورد CNAME می‌افزایید.",
  settingsAddrClaimHostLabel: "دامنه",
  settingsAddrClaimHostPlaceholder: "cloud.example.com",
  settingsAddrClaimHostInvalid: "دامنه‌ای مثل cloud.example.com وارد کنید.",
  settingsAddrClaim: "وصل کن",
  settingsAddrRemove: "حذف",
  settingsAddrRecordsTitle: "رکوردهای DNS",
  settingsAddrRecordsHint:
    "رکوردهایی که این دامنه پس از واگذاری نگه می‌دارد (ایمیل، نام‌های دیگر). پیش از تغییر نام‌سرورها همه‌ی رکوردهای امروز دامنه را اضافه کنید؛ هر رکوردی که نباشد از آن پس پاسخ نمی‌دهد.",
  settingsAddrRecordSystem: "(تنظیم‌شده توسط پلتفرم)",
  settingsAddrZoneRecordName: "نام (@ برای خود دامنه)",
  settingsAddrZoneRecordType: "نوع",
  settingsAddrRecordValues: "مقدارها",
  settingsAddrRecordValuesHint: "هر مقدار در یک خط، مثلاً 10 mx.example.com",
  settingsAddrRecordTtl: "TTL (ثانیه)",
  settingsAddrRecordAdd: "افزودن رکورد",
  settingsAddrRecordEdit: "ویرایش",
  settingsAddrRecordSave: "ذخیره",
  settingsAddrStatusConnected: "وصل است",
  settingsAddrStatusWaiting: "در انتظار DNS…",
  settingsAddrStatusRemoving: "در حال حذف…",
  settingsAddrStatusFailed: "وصل نشد: {reason}",
  settingsAddrRecordsIntro:
    "این رکوردها را جایی که DNS ‏{host} مدیریت می‌شود بیفزایید. وقتی پاسخ دهند خودش وصل می‌شود؛ ممکن است چند دقیقه طول بکشد.",
  settingsAddrNameserversIntro:
    "اگر {host} دامنه‌ای است که خریده‌اید، سرورهای نام آن را جایی که خریده‌اید با این‌ها جایگزین کنید، سپس هر ناحیه DNS که فروشنده دامنه برای آن ساخته است را همان‌جا حذف کنید (وگرنه تا دو روز به برخی شبکه‌ها پاسخ می‌دهد). اگر نامی زیر دامنه‌ای دیگر است، برای آن یک رکورد NS به این سرورهای نام بیفزایید، جایی که DNS آن دامنه مدیریت می‌شود.",
  settingsAddrNameserversPending: "سرورهای نام تا لحظه‌ای دیگر اینجا می‌آیند…",
  settingsAddrRecordName: "نام",
  settingsAddrRecordType: "نوع",
  settingsAddrRecordValue: "مقدار",
  settingsAddrCopy: "کپی",
  settingsAddrCopied: "کپی شد",
  settingsAddrAppTitle: "نشانی‌ها",
  settingsAddrAppIntro:
    "همه نشانی‌هایی که این برنامه روی آن‌ها پاسخ می‌دهد. نشانی اصلی پیوند آن در همه‌جاست.",
  settingsAddrAppLoading: "در حال بارگذاری نشانی‌ها…",
  settingsAddrAppLoadFailed: "نشانی‌ها بارگذاری نشدند.",
  settingsAddrAppAddLabel: "افزودن نشانی",
  settingsAddrAppAddHint:
    "زیر دامنه‌ای که {@team} شما واگذار کرده، یا دامنه‌ای که برای این برنامه وصل شده است.",
  settingsAddrAppAddPlaceholder: "shop.apps.example.com",
  settingsAddrKindFlat: "نشانی پیشین",
  settingsAddrKindDotted: "استاندارد",
  settingsAddrKindHandover: "دامنه واگذارشده",
  settingsAddrKindOwn: "دامنه خودتان",
};
