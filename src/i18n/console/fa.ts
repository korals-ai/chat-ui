import type { ConsoleKey } from "./en";

export const fa: Record<ConsoleKey, string> = {
  consoleTitle: "کنسول {@provider}",
  consoleManaging: "در حال مدیریت {name} ({slug})",
  consoleCancel: "انصراف",
  consoleClose: "بستن",
  consoleSave: "ذخیره",
  consoleSaving: "در حال ذخیره…",
  consoleLoadingTeams: "در حال بارگذاری {@teams}…",
  consoleNoTeams: "هنوز {@team}ی وجود ندارد.",
  consoleUnnamedTeam: "({@team} بی‌نام)",

  consoleBrandTitle: "برند",
  consoleBrandIntro:
    "نام محصول، لوگو و متن صفحهٔ گفتگوی خالی. برای استفاده از پیش‌فرض پلتفرم، فیلد را خالی بگذارید. تغییرات در بارگذاری بعدی رابط کاربری شما اعمال می‌شود.",
  consoleBrandLoading: "در حال بارگذاری برند…",
  consoleBrandSaved:
    "برند ذخیره شد. در بارگذاری بعدی رابط کاربری شما اعمال می‌شود.",
  consoleBrandProductName: "نام محصول",
  consoleBrandProductNamePlaceholder: "مثلاً Acme Analytics",
  consoleBrandTagline: "شعار",
  consoleBrandLogoUrl: "نشانی لوگو",
  consoleBrandLogoUrlPlaceholder: "https://… یا /path یا data:image/…",
  consoleBrandHeading: "عنوان گفتگوی خالی",
  consoleBrandSubtext: "متن زیر عنوان گفتگوی خالی",
  consoleBrandQuickStartsLabel: "پیشنهادهای شروع سریع (هر خط یکی)",
  consoleBrandTerms: "شرایط استفاده (مارک‌داون)",
  consoleBrandPrivacy: "سیاست حریم خصوصی (مارک‌داون)",
  consoleBrandLegalHelp:
    "در ‎/terms و ‎/privacy نمایش داده می‌شود. ‎{legalEntity}، ‎{domain}، ‎{legalEmail}، ‎{privacyEmail}، ‎{operatorAddress} و ‎{serviceDescription} با مقدارهای برند شما پر می‌شوند. خالی بگذارید تا نوشته شود منتشر نشده است.",
  consoleBrandQuickStarts: "پیشنهادهای شروع سریع",
  consoleBrandLog: "نمایش لاگ",
  consoleBrandLogHelp:
    "زبانهٔ لاگ کنار گفتگو: فرمان‌ها، فایل‌ها و وب‌سایت‌هایی که دستیار روی آن‌ها کار می‌کند.",
  consoleBrandProGrid: "جدول کامل",
  consoleBrandProGridHelp:
    "جدول‌های دستیار در جدول کامل باز می‌شوند: نمودار، انتخاب ستون، گروه‌بندی. به مجوز AG Grid Enterprise در نصب نیاز دارد؛ بدون آن هر جدول چند ثانیه نشان آزمایشی نشان می‌دهد.",
  consoleBrandAiToolkit: "پرسش از جدول",
  consoleBrandAiToolkitHelp:
    "کادری روی جدول کامل که عضو در آن می‌نویسد چه چیزی فیلتر، مرتب یا گروه‌بندی شود؛ درخواست به‌صورت یک گفتگوی خصوصی کوتاه روی مدل تیم اجرا می‌شود.",
  consoleBrandSave: "ذخیرهٔ برند",

  consoleFilesIntro:
    "فایل‌های {md} سطح بالا (مثلاً {agents}) دستورالعمل‌های دستیار هستند و به ترتیب مسیر کنار هم قرار می‌گیرند؛ فایل‌های زیر {skillsDir} مهارت‌ها هستند. تغییرات از پیام بعدی در همهٔ گفتگوهای {@teams}ی شما اعمال می‌شود.",
  consoleFilesLoading: "در حال بارگذاری فایل‌ها…",
  consoleFilesEmpty: "هنوز فایلی وجود ندارد. از پایین یکی اضافه کنید.",
  consoleFileMeta: "{size} · به‌روزرسانی {when}",
  consoleFileOpen: "باز کردن",
  consoleFileEditing: "در حال ویرایش",
  consoleFileEditingPath: "در حال ویرایش {path}",
  consoleFileDelete: "حذف",
  consoleFileConfirmDelete: "تأیید حذف",
  consoleFileLoadingContent: "در حال بارگذاری محتوا…",
  consoleFileContentOf: "محتوای {path}",
  consoleFileSaved: "{path} ذخیره شد. از پیام بعدی اعمال می‌شود.",
  consoleFileCreated: "{path} ساخته شد. از پیام بعدی اعمال می‌شود.",
  consoleFileDeleted: "{path} حذف شد. از پیام بعدی اعمال می‌شود.",
  consoleFileRestored:
    "{path} به نسخهٔ #{seq} بازگردانده شد. از پیام بعدی اعمال می‌شود.",
  consoleAddFileTitle: "افزودن فایل",
  consoleAddFileHelp:
    "نام فایل دستورالعمل یک نام {md} در سطح بالاست (حروف، ارقام، {dot}، {underscore}، {dash})، مثلاً {agents} یا {tone}؛ {claude} پذیرفته نمی‌شود. فایل مهارت زیر {skillsDir} قرار می‌گیرد و نامش با حروف کوچک، ارقام و خط تیره است، مثلاً {skillExample}.",
  consoleAddFilePath: "مسیر",
  consoleAddFileContent: "محتوا",
  consoleAddFileContentLabel: "محتوای فایل جدید",
  consoleCreating: "در حال ساخت…",
  consoleCreate: "ساختن",

  consoleHistoryTitle: "تاریخچه",
  consoleHistoryIntro:
    "هر ذخیره نگه داشته می‌شود. بازگردانی، آن نسخه را دوباره به‌عنوان جدیدترین نسخه ذخیره می‌کند.",
  consoleHistoryLoading: "در حال بارگذاری تاریخچه…",
  consoleHistoryDeleted: "حذف‌شده",
  consoleHistoryCurrent: "فعلی",
  consoleHistoryRestore: "بازگردانی",
  consoleHistoryRestoring: "در حال بازگردانی…",
  consoleHistoryShowContent: "نمایش محتوا",

  consoleModelsTitle: "مدل‌ها",
  consoleModelsIntro:
    "مدل‌های هوش مصنوعی که {@teams}ی شما می‌توانند استفاده کنند. مدل‌های تیک‌خورده پیش‌فرض همهٔ {@teams} هستند؛ برای محدودتر (یا گسترده‌تر) کردن فهرست فقط برای یک {@team}، آن {@team} را در پایین باز کنید؛ حداکثر تا مدل‌هایی که به شما داده شده است.",
  consoleModelsNotGranted:
    "در اختیار شما نیست (از پلتفرم درخواست کنید): {models}",
  consoleModelsSaveDefaults: "ذخیرهٔ مدل‌های پیش‌فرض",
  consoleModelsUseAllGranted: "استفاده از همهٔ مدل‌های مجاز",
  consoleModelsDefaultsReset:
    "مدل‌های پیش‌فرض بازنشانی شد: {@teams} همهٔ مدل‌های مجاز را دریافت می‌کنند.",
  consoleModelsDefaultsSaved:
    "مدل‌های پیش‌فرض ذخیره شد. برای هر {@team}ی که تنظیم اختصاصی ندارد اعمال می‌شود.",
  consoleModelsPerTeam: "تنظیمات اختصاصی هر {@team}",
  consoleModelsInherits: "پیش‌فرض را دنبال می‌کند",
  consoleModelsOverrideCount_one: "اختصاصی: {n} مدل",
  consoleModelsOverrideCount_other: "اختصاصی: {n} مدل",
  consoleModelsEdit: "ویرایش",
  consoleModelsSaveOverride: "ذخیرهٔ تنظیم اختصاصی",
  consoleModelsClearOverride: "حذف تنظیم اختصاصی",
  consoleModelsOverrideCleared: "{team} اکنون مدل‌های پیش‌فرض را دنبال می‌کند.",
  consoleModelsOverrideSaved: "تنظیم اختصاصی مدل‌ها برای {team} ذخیره شد.",

  consolePricingTitle: "قیمت‌های شما",
  consolePricingIntro:
    "مبلغی که {@teams}ی شما می‌پردازند، به‌صورت ضریبی از هزینهٔ مصرفشان: قیمت خود مدل هوش مصنوعی، و قیمت فهرست پردازش برای فضاهای کاری، سندباکس‌ها و برنامه‌ها. پلتفرم قیمت خودش را برای همان مصرف از موجودی پلتفرم شما برمی‌دارد؛ هرچه {@teams}ی شما بیش از آن بپردازند مال شماست.",
  consolePricingLoading: "در حال بارگذاری قیمت‌های شما…",
  consolePricingCurrentLabel: "قیمت‌های فعلی",
  consolePricingModel: "مدل‌های هوش مصنوعی",
  consolePricingCompute: "پردازش",
  consolePricingResourceLine:
    "{resource}: {@teams}ی شما {price} هزینه را می‌پردازند؛ پلتفرم از شما {wholesale} می‌گیرد.",
  consolePricingExample:
    "{resource}: برای {cost} هزینه، {@team} شما {price} می‌پردازد، پلتفرم {wholesale} از شما می‌گیرد و {keeps} به شما می‌رسد.",
  consolePricingRecentChanges: "تغییرات اخیر",
  consolePricingChangesLabel: "تغییرات قیمت",
  consolePricingChangeLine:
    "مدل‌ها {model}، پردازش {compute} (پلتفرم {modelWholesale}، {computeWholesale})",
  consolePricingEditTitle: "تغییر قیمت‌ها",
  consolePricingModelLabel: "مدل‌های هوش مصنوعی (ضریب هزینه)",
  consolePricingComputeLabel: "پردازش (ضریب هزینه)",
  consolePricingInvalid:
    "عددی مانند 1.5 از 0 تا 100 وارد کنید (تا چهار رقم اعشار).",
  consolePricingBelowWholesale:
    "{resource} با {price} کمتر از قیمتی است که پلتفرم از شما می‌گیرد ({wholesale}): به‌ازای هر {cost} هزینه، {loss} از جیب شما می‌رود.",
  consolePricingSave: "ذخیرهٔ قیمت‌ها",
  consolePricingSaveFailed: "قیمت‌های شما تغییر نکرد. {detail}",
  consolePricingSaved:
    "قیمت‌ها ذخیره شد. از این پس {@teams}ی شما برای مدل‌ها {model} و برای پردازش {compute} هزینه را می‌پردازند.",
  consolePricingUnchanged: "این‌ها همین حالا قیمت‌های شماست. چیزی تغییر نکرد.",
  consolePricingConfirmTitle:
    "قیمت مدل‌ها {model} و قیمت پردازش {compute} شود؟",
  consolePricingConfirmBody:
    "{@teams}ی شما از لحظهٔ ذخیره، قیمت‌های جدید را برای مصرف می‌پردازند. مصرف پیش از آن با قیمت قبلی حساب می‌شود.",
  consolePricingConfirm: "تغییر قیمت‌ها",
  consoleOwnerBalanceLine: "موجودی شما نزد پلتفرم: {amount}",
  consoleOwnerBalanceEmpty:
    "موجودی شما تمام شده است، پس تیم‌های شما نمی‌توانند کار تازه‌ای شروع کنند (کارهای در جریان تمام می‌شوند). از پلتفرم بخواهید موجودی شما را افزایش دهد.",
  consoleOwnerBalanceLow:
    "موجودی شما رو به پایان است. پیش از تمام شدن، از پلتفرم بخواهید آن را افزایش دهد.",

  consolePromoTitle: "اعتبار هدیه",
  consolePromoIntro:
    "به یکی از {@teams}یتان اعتبار رایگان بدهید، مثلاً برای یک کمپین. این هزینهٔ بازاریابی خود شماست: آنچه می‌دهید از طلب شما از پلتفرم کم می‌شود. فقط {@teams}یی که پیش‌پرداخت می‌کنند می‌توانند آن را دریافت کنند.",
  consolePromoNoCurrency:
    "ارز صورت‌حساب شما هنوز تعیین نشده است، بنابراین نمی‌توان اعتبار هدیه داد. از پلتفرم بخواهید آن را تعیین کند.",
  consolePromoGivenHeading: "اعتبار هدیهٔ داده‌شده",
  consolePromoGivenListLabel: "اعتبار هدیهٔ داده‌شده به {team}",
  consolePromoNoneYet: "هنوز موردی نیست.",
  consolePromoGrantGiven: "اعتبار هدیه",
  consolePromoGrantTakenBack: "پس گرفته شد",
  consolePromoGrantReason: "دلیل: {note}",
  consolePromoTakeBack: "پس گرفتن",
  consolePromoTakenBack: "پس گرفته شد",
  consolePromoAdded: "{amount} اعتبار هدیه به {team} اضافه شد.",
  consolePromoAlreadyGiven:
    "این اعتبار پیش‌تر داده شده بود. چیز تازه‌ای اضافه نشد.",
  consolePromoTookBack: "{amount} اعتبار هدیه پس گرفته شد.",
  consolePromoAlreadyTakenBack:
    "این اعتبار پیش‌تر پس گرفته شده بود. چیزی تغییر نکرد.",
  consolePromoGiveFormLabel: "دادن اعتبار هدیه به {team}",
  consolePromoAmountLabel: "مبلغ ({currency})",
  consolePromoAmount: "مبلغ",
  consolePromoReference: "کمپین یا شناسه",
  consolePromoReferencePlaceholder: "مثلاً spring-launch",
  consolePromoNoteLabel: "یادداشت (اختیاری)",
  consolePromoNote: "یادداشت",
  consolePromoAmountInvalid: "مبلغی مانند 25 یا 25.50 وارد کنید.",
  consolePromoGiveFailed: "اعتبار اضافه نشد. {detail}",
  consolePromoAdding: "در حال افزودن…",
  consolePromoGive: "دادن اعتبار هدیه",
  consolePromoGiveAmount: "دادن {amount} اعتبار هدیه",
  consolePromoTakeBackTitle: "این اعتبار هدیه پس گرفته شود؟",
  consolePromoTakeBackBody:
    "{amount} ({reference}) از اعتبار {team} کم می‌شود، حتی اگر موجودی آن‌ها زیر صفر برود، و دیگر از طلب شما از پلتفرم کسر نمی‌شود. این کار فقط یک بار انجام‌شدنی است.",
  consolePromoReason: "دلیل",
  consolePromoTakeBackFailed: "اعتبار پس گرفته نشد. {detail}",
  consolePromoTakingBack: "در حال پس گرفتن…",
  consolePromoTakeBackConfirm: "پس گرفتن اعتبار",
  consoleFilePathClaudeReserved:
    "نام CLAUDE.md رزرو شده است. فایل دستورالعمل را AGENTS.md (یا نام دیگری با پسوند .md) بنامید.",
  consoleFilePathSkillName:
    "نام مهارت از حروف کوچک انگلیسی، رقم و خط تیره تشکیل می‌شود (حداکثر ۶۴ نویسه).",
  consoleFilePathSkillFolder:
    "فایل‌های مهارت را داخل پوشه‌ی خودش بگذارید، مثلاً {example}.",
  consoleFilePathShape:
    "از یک فایل .md در سطح بالا (مثلاً AGENTS.md)، یک فایل مهارت زیر {root}/<name>/ یا یک فایل نقش {agents}/<name>.md استفاده کنید.",
  consoleFilePathRoleName:
    "نام نقش از حروف کوچک انگلیسی، رقم و خط تیره تشکیل می‌شود (حداکثر ۶۴ نویسه).",

  consoleToolsTitle: "ابزارها",
  consoleToolsIntro:
    "ابزارهایی که دستیار {@teams}ی شما می‌تواند استفاده کند. ابزارهای تیک‌خورده پیش‌فرض همهٔ {@teams} هستند؛ برای محدودتر (یا گسترده‌تر) کردن فهرست فقط برای یک {@team}، آن {@team} را در پایین باز کنید؛ حداکثر تا ابزارهایی که به شما داده شده است.",
  consoleToolsNotGranted:
    "در اختیار شما نیست (از پلتفرم درخواست کنید): {tools}",
  consoleToolsSaveDefaults: "ذخیرهٔ ابزارهای پیش‌فرض",
  consoleToolsUseAllGranted: "استفاده از همهٔ ابزارهای مجاز",
  consoleToolsDefaultsReset:
    "ابزارهای پیش‌فرض بازنشانی شد: {@teams} همهٔ ابزارهای مجاز را دریافت می‌کنند.",
  consoleToolsDefaultsSaved:
    "ابزارهای پیش‌فرض ذخیره شد. برای هر {@team}ی که تنظیم اختصاصی ندارد اعمال می‌شود.",
  consoleToolsOverrideCount_one: "اختصاصی: {n} ابزار",
  consoleToolsOverrideCount_other: "اختصاصی: {n} ابزار",
  consoleToolsOverrideCleared: "{team} اکنون ابزارهای پیش‌فرض را دنبال می‌کند.",
  consoleToolsOverrideSaved: "تنظیم اختصاصی ابزارها برای {team} ذخیره شد.",

  consoleMcpTitle: "سرورهای MCP راه دور",
  consoleMcpIntro:
    "سرورهای MCP که همهٔ {@teams} {@provider} شما به آن‌ها دسترسی دارند. نشانی پس از ذخیره تغییر نمی‌کند؛ توکن به‌صورت رمزشده نگه‌داری می‌شود و دیگر نمایش داده نمی‌شود.",
  consoleMcpNone: "هنوز سروری نیست.",
  consoleMcpEnabled: "فعال",
  consoleMcpSendUser: "معرفی کاربر به سرور",
  consoleMcpSendUserHint:
    "در هر درخواست به این سرور می‌گوید کدام کاربر درخواست داده است. این پیام امضاشده فقط ۵ دقیقه و فقط برای همین سرور معتبر است. فقط برای سروری روشن کنید که خودتان اداره می‌کنید.",
  consoleMcpAddTitle: "افزودن سرور",
  consoleMcpSlug: "نام (حروف، ارقام، خط تیره)",
  consoleMcpSlugPlaceholder: "crm",
  consoleMcpUrl: "نشانی سرور",
  consoleMcpUrlPlaceholder: "https://mcp.example.com/mcp",
  consoleMcpDescription: "کاربرد آن",
  consoleMcpToken: "توکن Bearer (اختیاری)",
  consoleMcpAdd: "افزودن سرور",

  consoleEditHeading: "عنوان",
  consoleEditSubtext: "زیرعنوان",
  consoleEditQuickStarts: "شروع‌های سریع",
  consoleEditPersona: "دستورهای دستیار",
  consoleEditPersonaHint:
    "AGENTS.md {@provider} شما: آنچه به دستیار برای همهٔ {@teams} گفته می‌شود. از پیام بعدی اعمال می‌شود.",
  consoleEditBrandHint: "همهٔ {@teams} {@provider} شما این را می‌بینند.",
  consoleEditLinesHint:
    "هر کدام در یک خط. همهٔ {@teams} {@provider} شما این‌ها را می‌بینند.",
  consoleEditBarLabel: "ویرایش به‌عنوان مدیر {@provider}",
  consoleEditViewAsMember: "نمایش مانند عضو",
  consoleEditShowControls: "نمایش ابزارهای ویرایش {@provider}",
};
