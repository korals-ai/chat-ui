import type { en } from "./en";

export const fa: Record<keyof typeof en, string> = {
  staffTitle: "کارکنان پلتفرم",
  staffNavLabel: "صفحه‌های کارکنان",
  staffNavProviders: "{@providers}",
  staffNavTools: "فهرست ابزارها",
  staffNavFiles: "فایل‌های پلتفرم",
  staffNavConnectors: "اتصال‌های پلتفرم",
  staffNavStaff: "کارکنان",
  staffSignOut: "خروج",
  staffSigningIn: "در حال ورود…",
  staffSignInFailed: "ورود ناموفق بود",
  staffSignInAgain: "ورود دوباره",
  staffNotStaffTitle: "فقط کارکنان پلتفرم",
  staffNotStaffBody:
    "این حساب نقشی در پلتفرم ندارد. از یکی از کارکنان بخواهید به شما نقش بدهد، سپس دوباره وارد شوید.",
  staffUnavailableTitle: "صفحه‌های کارکنان در دسترس نیست",

  staffOptional: "(اختیاری)",
  staffListHint: "(هر کدام در یک خط یا جداشده با ویرگول)",
  staffSaving: "در حال ذخیره…",
  staffCreating: "در حال ساخت…",
  staffSaved: "ذخیره شد.",
  staffSaveChanges: "ذخیره‌ی تغییرات",
  staffDelete: "حذف",
  staffBackToProviders: "بازگشت به {@providers}",

  staffProvidersTitle: "{@providers}",
  staffProvidersListTitle: "همه‌ی {@providers}",
  staffProvidersNew: "{@provider} تازه",
  staffProvidersNone: "هنوز {@provider}ی نیست.",
  staffProvidersSlug: "شناسه",
  staffProvidersName: "نام نمایشی",
  staffProvidersStatus: "وضعیت",
  staffProvidersFiles: "فایل‌ها",

  staffProviderNewTitle: "{@provider} تازه",
  staffProviderNewCore: "پیکربندی اصلی",
  staffProviderCreate: "ساخت {@provider}",
  staffProviderOwnerId: "شناسه‌ی مالک",
  staffProviderOwnerIdHint: "(مالکی که به آن تعلق دارد)",
  staffProviderPlatform: "پلتفرم",
  staffProviderPlatformHint:
    "(شناسه‌ی پلتفرمی که به آن می‌پیوندد؛ نشانی‌اش ‎<name>.<platform domain>‎ است)",
  staffProviderMainName: "نام",
  staffProviderMainNameHint: "(نخستین نام نشانی‌اش؛ خالی یعنی همان شناسه)",
  staffProviderOrigins: "مبداها",
  staffProviderInviteFrom: "فرستنده‌ی دعوت",
  staffProviderInviteFromHint:
    "(فرستنده‌ی ایمیل دعوت و ورود؛ نشانی‌ای که نصب اجازه‌ی ارسال از آن را دارد)",
  staffProviderIssuer: "صادرکننده‌ی ورود",
  staffProviderIssuerHint:
    "(همان iss؛ روی میزبان پیش‌فرض مالک، https://<owner>.<login zone>/realms/<realm>)",
  staffProviderMissing: "هیچ {@provider}ی این شناسه را ندارد.",
  staffProviderCore: "پیکربندی اصلی",
  staffProviderActive: "فعال",
  staffProviderDisabled: "غیرفعال",
  staffProviderBrand: "JSON نشان تجاری",
  staffProviderBrandHint: "({} آن را پاک می‌کند)",
  staffProviderBrandInvalid: "نشان تجاری باید یک شیء JSON باشد.",

  staffIssuersTitle: "صادرکننده‌های ورود",
  staffIssuersIntro:
    "توکن هر صادرکننده‌ی این فهرست برای این {@provider} پذیرفته می‌شود؛ ورودهای تازه به صادرکننده‌ی نشان‌دار می‌روند. جابه‌جا کردن ورود، صادرکننده‌ی قبلی را معتبر نگه می‌دارد تا کاربران واردشده تا حذف آن وارد بمانند.",
  staffIssuerManaged: "ساخته‌ی identity",
  staffIssuerBrought: "آورده‌شده",
  staffIssuerSignsInHere: "ورود از اینجا",
  staffIssuerUseForSignIn: "استفاده برای ورود",
  staffIssuerStopTrusting: "لغو اعتماد",
  staffIssuerAddTitle: "اعتماد به صادرکننده‌ای دیگر",
  staffIssuerAddIntro:
    "کلاینت را خالی بگذارید تا identity کلاینت‌ها را آنجا بسازد؛ برای استفاده از کلاینت‌های موجود، کلاینت و نشانی خروج و ثبت‌نام را با هم پر کنید.",
  staffIssuerClientId: "شناسه‌ی کلاینت",
  staffIssuerCliClientId: "شناسه‌ی کلاینت CLI",
  staffIssuerLogoutUrl: "نشانی خروج (با {return_to})",
  staffIssuerSignupUrl: "نشانی ثبت‌نام",
  staffIssuerTrust: "اعتماد به صادرکننده",

  staffModelsTitle: "مجوز مدل‌ها",
  staffModelsIntro:
    "مدل‌های نیازمند تأییدی که این {@provider} می‌تواند ارائه کند. مدل‌های پیش‌فرض همیشه ارائه می‌شوند؛ پیش‌فرض‌ها را خود {@provider} انتخاب می‌کند.",
  staffToolGrantsTitle: "مجوز ابزارها",
  staffToolGrantsIntro:
    "ابزارهای نیازمند تأیید از فهرست پلتفرم که این {@provider} می‌تواند ارائه کند.",
  staffGrantGranted: "مجاز",
  staffGrantDefault: "مجاز به‌طور پیش‌فرض",
  staffGrantNothing: "چیزی در اینجا به مجوز نیاز ندارد.",
  staffGrantSave: "ذخیره‌ی مجوزها",

  staffFontsTitle: "قلم‌های اسناد",
  staffFontsIntro:
    "قلم‌هایی که مبدل اسناد برای سندهای همه‌ی {@providers} به کار می‌برد، ظرف یک دقیقه. فقط قلمی را از ناشرش یا منبعی مطمئن بارگذاری کنید، هرگز فایلی که یک {@provider} فرستاده: مبدلی که همه‌ی {@teams} شریک‌اند آن را تجزیه می‌کند.",
  staffFontsNone:
    "هنوز قلمی نیست: اسناد از قلم‌های پیش‌فرض مبدل استفاده می‌کنند.",
  staffFontsFile: "فایل قلم (.ttf یا .otf، تا ۱۶ مگابایت)",
  staffFontsUpload: "بارگذاری قلم",

  staffCredentialTitle: "کلید API",
  staffCredentialIntro:
    "کلیدی که سامانه‌های خود {@provider} با آن ‎/api/provider را فرا می‌خوانند. ساختن کلید تازه، کلید قبلی را باطل می‌کند.",
  staffCredentialShownOnce: "همین حالا کپی کنید: دوباره نشان داده نمی‌شود.",
  staffCredentialActive: "یک کلید فعال، ساخته‌شده در {when}.",
  staffCredentialNone: "کلید فعالی نیست.",
  staffCredentialMint: "ساخت کلید تازه",
  staffCredentialRevoke: "ابطال",
  staffCredentialConfirmRevoke: "تأیید ابطال",

  staffToolsTitle: "فهرست ابزارها",
  staffToolsOffered: "ابزارهای ارائه‌شده",
  staffToolsIntro:
    "ابزاری که اینجا نیست به هیچ‌کس ارائه نمی‌شود. ابزار پیش‌فرض به همه‌ی {@providers} می‌رسد؛ ابزار نیازمند تأیید فقط به آن‌هایی که مجوزش را دارند.",
  staffToolsNone: "هیچ ابزاری ارائه نمی‌شود.",
  staffToolsPolicy: "سیاست",
  staffToolsPolicyDefault: "همه‌ی {@providers}",
  staffToolsPolicyApproval: "با مجوز",
  staffToolsWithdraw: "پس گرفتن",
  staffToolsOfferTitle: "ارائه‌ی یک ابزار",
  staffToolsOfferIntro: "ابزارهایی که اپراتور فضای کار می‌تواند اجرا کند.",
  staffToolsName: "ابزار",
  staffToolsPick: "یک ابزار انتخاب کنید",
  staffToolsOffer: "ارائه‌ی ابزار",

  staffFilesTitle: "فایل‌های پلتفرم",
  staffFilesIntro:
    "دستورها و مهارت‌هایی که دستیار هر {@provider} می‌گیرد، پیش از فایل‌های خود {@provider}.",

  staffConnectorsTitle: "اتصال‌های پلتفرم",
  staffConnectorsIntro:
    "یک بار وصل کنید تا همه‌ی {@teams} همه‌ی {@providers} بدون اتصال جداگانه از آن استفاده کنند.",
  staffConnectorsAudience: "همه‌ی {@teams} همه‌ی {@providers}",
  staffConnectorsNotShared: "مشترک نیست",
  staffConnectorsShared: "مشترک با همه‌ی {@teams}",
  staffConnectorsSharedAs: "مشترک با همه‌ی {@teams}، به‌عنوان {account}",
  staffConnectorsWarningOAuth:
    "همه‌ی {@teams} همه‌ی {@providers} به‌عنوان حساب {name}ای که با آن وارد می‌شوید عمل می‌کنند و داده‌های یکسانی از {name} می‌بینند. {@provider}، {@team} یا کاربری که اتصال خودش را دارد از همان استفاده می‌کند.",
  staffConnectorsWarningCredentials:
    "همه‌ی {@teams} همه‌ی {@providers} از این اطلاعات ورود {name} استفاده می‌کنند و داده‌های یکسانی از {name} می‌بینند. {@provider}، {@team} یا کاربری که اتصال خودش را دارد از همان استفاده می‌کند.",
  staffConnectorsAcknowledge:
    "می‌دانم که همه‌ی {@teams} همه‌ی {@providers} در این اتصال و داده‌هایش شریک خواهند بود.",

  staffListTitle: "کارکنان",
  staffListMembers: "کارکنان پلتفرم",
  staffListIntro:
    "کارکنان همه‌ی {@providers}، فهرست ابزارها، فایل‌ها و اتصال‌های پلتفرم و همین فهرست را مدیریت می‌کنند.",
  staffListGrantedBy: "اعطاشده توسط {by}، {when}",
  staffListRevoke: "ابطال",
  staffListConfirmRevoke: "تأیید ابطال",
  staffListGrantTitle: "اعطای نقش کارکنان",
  staffListEmail: "ایمیل",
  staffListGrant: "اعطا",
};
