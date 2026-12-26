import { useState } from "react";
import { t, uiDir, type MessageKey } from "@/i18n";
import { useAuth } from "react-oidc-context";
import { Link, useNavigate } from "react-router-dom";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Bell,
  CreditCard,
  LogOut,
  Moon,
  Sun,
  UserPlus,
  Smile,
  Check,
  Settings as SettingsIcon,
  Wallet,
} from "lucide-react";

import AvatarPickerDialog from "@/auth/AvatarPickerDialog";
import InvitesDialog from "@/auth/InvitesDialog";
import { isSessionRestorePending } from "@/auth/sessionRestore";
import { signOut } from "@/auth/signOut";
import { useMe } from "@/auth/useMe";
import Avatar from "@/components/Avatar";
import CreditDialog from "@/components/credit/CreditDialog";
import {
  creditLevel,
  isCreditNegative,
  isServicePaused,
  useCredit,
} from "@/components/credit/useCredit";
import { appUrl } from "@/lib/basePath";
import { formatMoney } from "@/lib/formatMoney";
import { useNotificationPrefs } from "@/lib/notificationPrefs";
import { useTheme } from "@/lib/theme";
import {
  disableTurnCompleteNotifications,
  enableTurnCompleteNotifications,
  notificationsBlocked,
} from "@/lib/turnNotifications";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/auth/types";
import { switchTenant } from "./activeTenant";

interface Props {
  onSignInClick?: () => void;
  onSignUpClick?: () => void;
}

const CREDIT_LEVEL_TEXT = {
  ok: "text-[var(--color-text-muted)]",
  low: "text-amber-700 dark:text-amber-400",
  empty: "text-red-700 dark:text-red-400",
} as const;

const ROLE_LABEL: Record<UserRole, MessageKey> = {
  admin: "accountRoleAdminInline",
  member: "accountRoleMemberInline",
};

export default function UserMenu({ onSignInClick, onSignUpClick }: Props = {}) {
  const auth = useAuth();
  const [invitesOpen, setInvitesOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [creditOpen, setCreditOpen] = useState(false);
  const notifyEnabled = useNotificationPrefs((s) => s.enabled);
  const [notifyBlocked, setNotifyBlocked] = useState(notificationsBlocked);
  const theme = useTheme((s) => s.theme);
  const toggleTheme = useTheme((s) => s.toggle);

  const me = useMe();
  const credit = useCredit().data;
  const navigate = useNavigate();

  if (!auth.isAuthenticated) {
    if (isSessionRestorePending(auth)) return null;
    if (!onSignInClick) return null;
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onSignInClick}
          className={cn(
            "flex h-8 items-center rounded-full px-4 text-[13px] font-medium",
            // On a dark app banner the accent outline vanishes; the banner
            // sets --color-login-ink to its own ink.
            "border border-[var(--color-login-ink,var(--color-accent))] bg-transparent text-[var(--color-login-ink,var(--color-accent))]",
            "hover:bg-[var(--color-accent)]/10",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]",
          )}
        >
          {t("logIn")}
        </button>
        {onSignUpClick && (
          <button
            type="button"
            onClick={onSignUpClick}
            className={cn(
              "flex h-8 items-center rounded-full px-4 text-[13px] font-medium",
              "bg-[var(--color-accent)] text-[var(--color-accent-foreground)] hover:opacity-90",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]",
            )}
          >
            {t("signUp")}
          </button>
        )}
      </div>
    );
  }

  const email = me.data?.email ?? auth.user?.profile?.email?.toString() ?? "";
  const role = me.data?.role;
  const companyName = me.data?.company?.name;
  const isAdmin = role === "admin";
  const memberships = me.data?.memberships ?? [];
  const activeCompanyId = me.data?.company?.id;
  const userId = me.data?.id ?? "";
  // The public name the provider pins to this account stands in for its
  // e-mail, which is then written nowhere. Until /api/me answers, the pin is
  // unknown, so no address is shown yet.
  const pinnedName = me.data?.pinned_name ?? undefined;
  const shownName = pinnedName ?? me.data?.name;
  const knownEmail = me.data ? email : "";
  const name = shownName ?? knownEmail;
  const prepaidCredit = credit?.prepaid ? credit : null;
  const level = prepaidCredit ? creditLevel(prepaidCredit) : null;
  // An empty owner balance: the credit dialog's top-up would not help, so
  // the item says so and opens the paused page instead.
  const paused = isServicePaused(prepaidCredit ?? undefined);
  // A team balance below zero is shown as the signed number, in the danger
  // colour; "out of credit" is the wording only for a shut gate at zero.
  const negative = prepaidCredit ? isCreditNegative(prepaidCredit) : false;
  const balance = prepaidCredit
    ? formatMoney(prepaidCredit.balance_cents, prepaidCredit.currency)
    : "";

  return (
    <>
      <DropdownMenu.Root dir={uiDir()}>
        <DropdownMenu.Trigger asChild>
          <button
            className={cn(
              "flex h-9 min-w-9 items-center justify-center gap-2 rounded-full text-xs pointer-coarse:h-[44px] pointer-coarse:min-w-[44px]",
              pinnedName ? "ps-1 pe-3" : "sm:ps-1 sm:pe-3",
              "text-[var(--color-text-muted)] transition-colors sm:bg-[var(--color-surface-2)] hover:bg-[color-mix(in_srgb,var(--color-text)_24%,transparent)] hover:text-[var(--color-text)]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]",
            )}
            aria-label={
              level === "empty" && negative && !paused
                ? t("accountMenuLabelNegativeCredit", { amount: balance })
                : level === "empty"
                  ? t("accountMenuLabelOutOfCredit")
                  : level === "low"
                    ? t("accountMenuLabelLowCredit")
                    : t("accountMenuLabel")
            }
          >
            <span className="relative">
              <Avatar
                userId={userId}
                name={name}
                avatarKind={me.data?.avatar_kind}
                avatarColor={me.data?.avatar_color}
                avatarPreset={me.data?.avatar_preset}
                size={28}
                className={cn(
                  "ring-2 ring-[color-mix(in_srgb,var(--color-text)_55%,transparent)]",
                  pinnedName && "max-sm:hidden",
                )}
              />
              {(level === "low" || level === "empty") && (
                <span
                  data-testid="credit-alert-dot"
                  data-level={level}
                  className={cn(
                    "absolute -end-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-[var(--color-background)]",
                    level === "empty" ? "bg-red-500" : "bg-amber-500",
                  )}
                />
              )}
            </span>
            <span
              data-testid="account-trigger-label"
              dir={pinnedName ? "auto" : "ltr"}
              className={cn(
                "font-medium whitespace-nowrap text-[var(--color-text)]",
                !pinnedName && "max-sm:hidden",
              )}
            >
              {pinnedName ?? knownEmail}
            </span>
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align={uiDir() === "rtl" ? "start" : "end"}
            sideOffset={4}
            collisionPadding={8}
            className={cn(
              "z-50 w-[280px] max-w-[calc(100vw-16px)] rounded-md border border-[var(--color-border)]",
              "bg-[var(--color-surface)] p-1 shadow-lg",
            )}
          >
            <div
              data-testid="account-menu-identity"
              className="flex items-start gap-3 px-2 py-2 text-xs"
            >
              <Avatar
                userId={userId}
                name={name}
                avatarKind={me.data?.avatar_kind}
                avatarColor={me.data?.avatar_color}
                avatarPreset={me.data?.avatar_preset}
                size={36}
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                {shownName && shownName !== email && (
                  <div className="text-[13px] font-medium break-words text-[var(--color-text)]">
                    <bdi>{shownName}</bdi>
                  </div>
                )}
                {me.data && !pinnedName && (
                  <div
                    className={cn(
                      "break-all",
                      shownName && shownName !== email
                        ? "text-[var(--color-text-muted)]"
                        : "text-[13px] font-medium",
                    )}
                  >
                    <bdi>{email}</bdi>
                  </div>
                )}
                {companyName && (
                  <div className="break-words text-[var(--color-text-muted)]">
                    <bdi>{companyName}</bdi>
                    {role ? ` · ${t(ROLE_LABEL[role])}` : ""}
                  </div>
                )}
              </div>
            </div>

            <DropdownMenu.Separator className="my-1 h-px bg-[var(--color-border)]" />

            {memberships.length > 1 && (
              <>
                <DropdownMenu.Label className="px-2 py-1 text-caption font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
                  {t("accountMenuWorkspaces")}
                </DropdownMenu.Label>
                {memberships.map((m) => {
                  const isActive = m.company_id === activeCompanyId;
                  return (
                    <DropdownMenu.Item
                      key={m.company_id}
                      disabled={isActive}
                      onSelect={() => {
                        if (!isActive) switchTenant(m.company_id);
                      }}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs outline-none",
                        "focus:bg-[var(--color-surface-2)]",
                        isActive && "cursor-default",
                      )}
                    >
                      <Check
                        className={cn(
                          "h-3.5 w-3.5 shrink-0",
                          isActive ? "opacity-100" : "opacity-0",
                        )}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1 truncate">
                        <bdi>{m.name ?? t("accountMenuUnnamedWorkspace")}</bdi>
                      </span>
                      <span className="shrink-0 text-[var(--color-text-muted)]">
                        {t(ROLE_LABEL[m.role])}
                      </span>
                    </DropdownMenu.Item>
                  );
                })}
                <DropdownMenu.Separator className="my-1 h-px bg-[var(--color-border)]" />
              </>
            )}

            {prepaidCredit && level && (
              <DropdownMenu.Item
                data-testid="credit-menu-item"
                data-level={level}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs",
                  "outline-none focus:bg-[var(--color-surface-2)]",
                )}
                onSelect={() =>
                  paused ? navigate("/billing") : setCreditOpen(true)
                }
              >
                <Wallet className="h-3.5 w-3.5 shrink-0" />
                <span className="min-w-0 flex-1">{t("teamCredit")}</span>
                <span
                  className={cn(
                    "shrink-0 tabular-nums",
                    CREDIT_LEVEL_TEXT[negative ? "empty" : level],
                  )}
                >
                  {paused ? (
                    t("servicePaused")
                  ) : level === "empty" && !negative ? (
                    t("outOfCredit")
                  ) : (
                    <bdi data-testid="credit-menu-balance">{balance}</bdi>
                  )}
                </span>
              </DropdownMenu.Item>
            )}

            {isAdmin && (
              <DropdownMenu.Item asChild>
                <Link
                  to="/billing"
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs",
                    "outline-none focus:bg-[var(--color-surface-2)]",
                  )}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  {t("accountMenuManageBilling")}
                </Link>
              </DropdownMenu.Item>
            )}

            <DropdownMenu.Item asChild>
              <Link
                to="/settings"
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs",
                  "outline-none focus:bg-[var(--color-surface-2)]",
                )}
              >
                <SettingsIcon className="h-3.5 w-3.5" />
                {t("accountMenuSettings")}
              </Link>
            </DropdownMenu.Item>

            {isAdmin && (
              <DropdownMenu.Item
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs",
                  "outline-none focus:bg-[var(--color-surface-2)]",
                )}
                onSelect={() => setInvitesOpen(true)}
              >
                <UserPlus className="h-3.5 w-3.5" />
                {t("accountMenuInviteTeammate")}
              </DropdownMenu.Item>
            )}

            <DropdownMenu.Item
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs",
                "outline-none focus:bg-[var(--color-surface-2)]",
              )}
              onSelect={() => setAvatarOpen(true)}
            >
              <Smile className="h-3.5 w-3.5" />
              {t("accountMenuChangeAvatar")}
            </DropdownMenu.Item>

            <DropdownMenu.Item
              data-testid="theme-menu-item"
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs",
                "outline-none focus:bg-[var(--color-surface-2)]",
              )}
              onSelect={(e) => {
                e.preventDefault();
                toggleTheme();
              }}
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
              {theme === "dark" ? t("lightMode") : t("darkMode")}
            </DropdownMenu.Item>

            <DropdownMenu.Item
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs",
                "outline-none focus:bg-[var(--color-surface-2)]",
              )}
              onSelect={(e) => {
                e.preventDefault();
                if (notifyEnabled) {
                  disableTurnCompleteNotifications();
                  return;
                }
                void enableTurnCompleteNotifications().then(() =>
                  setNotifyBlocked(notificationsBlocked()),
                );
              }}
            >
              <Bell className="h-3.5 w-3.5 shrink-0" />
              <span className="min-w-0 flex-1">
                {t("accountMenuNotifyWhenDone")}
              </span>
              {notifyBlocked ? (
                <span
                  className="shrink-0 text-caption text-[var(--color-text-muted)]"
                  title={t("accountMenuNotifyBlockedHint")}
                >
                  {t("accountMenuNotifyBlocked")}
                </span>
              ) : (
                <Check
                  className={cn(
                    "h-3.5 w-3.5 shrink-0",
                    notifyEnabled ? "opacity-100" : "opacity-0",
                  )}
                  aria-hidden
                />
              )}
            </DropdownMenu.Item>

            <DropdownMenu.Item
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs",
                "outline-none focus:bg-[var(--color-surface-2)]",
              )}
              onSelect={() => void signOut(auth, appUrl("/"))}
            >
              <LogOut className="h-3.5 w-3.5" />
              {t("accountSignOut")}
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      {isAdmin && me.data?.company && (
        <InvitesDialog
          open={invitesOpen}
          onOpenChange={setInvitesOpen}
          companyId={me.data.company.id}
        />
      )}

      <AvatarPickerDialog open={avatarOpen} onOpenChange={setAvatarOpen} />
      {prepaidCredit && (
        <CreditDialog
          credit={prepaidCredit}
          open={creditOpen}
          onOpenChange={setCreditOpen}
        />
      )}
    </>
  );
}
