import { useState } from "react";
import { useAuth } from "react-oidc-context";
import { X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { useApiClient, type ApiError } from "@/auth/apiClient";
import type { AwaitingInvite } from "@/auth/authActions";
import { signOut } from "@/auth/signOut";
import { t, withNodes } from "@/i18n";
import { appUrl } from "@/lib/basePath";

interface Props {
  /** The invites a pending_invites refusal listed; null keeps it shut. */
  invites: AwaitingInvite[] | null;
  /** The invite was accepted: the account now belongs to its workspace. */
  onJoined: () => void;
  /** The person chose a workspace of their own instead; it signs them up
   * with ignore_pending_invites, and a refusal it throws is shown here. */
  onCreateOwn: () => Promise<void>;
}

// The busy marker of the secondary action (no invite has this id).
const CREATE_OWN = "create-own";

/**
 * The choice for a signed-in person with no workspace whose verified email
 * a workspace invited: POST /api/tenants refused to open a new one without
 * asking (pending_invites). Join (the primary action) accepts the invite by
 * its id; "Create my own workspace instead" signs up anyway and leaves the
 * invite pending. It works whichever tab or device they finished signing up
 * in; the invite link's token is not needed.
 */
export default function PendingInviteDialog({
  invites,
  onJoined,
  onCreateOwn,
}: Props) {
  const auth = useAuth();
  const api = useApiClient();
  const claimName = auth.user?.profile?.name?.toString().trim() ?? "";
  const [enteredName, setEnteredName] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const name = claimName || enteredName.trim();

  const createOwn = async () => {
    if (busyId) return;
    setBusyId(CREATE_OWN);
    setErr(null);
    try {
      await onCreateOwn();
    } catch (e) {
      const apiErr = e as ApiError;
      setErr(apiErr.detail ?? apiErr.message ?? t("accountSomethingWentWrong"));
    }
    setBusyId(null);
  };

  const join = async (invite: AwaitingInvite) => {
    const id_token = auth.user?.id_token;
    if (!id_token || !name || busyId) return;
    setBusyId(invite.invite_id);
    setErr(null);
    try {
      await api.post("/api/invites/accept", {
        invite_id: invite.invite_id,
        id_token,
        user_name: name,
      });
      onJoined();
    } catch (e) {
      const apiErr = e as ApiError;
      setErr(apiErr.detail ?? apiErr.message ?? t("accountSomethingWentWrong"));
    }
    setBusyId(null);
  };

  const handleSignOut = () => signOut(auth, appUrl("/"));

  return (
    <Dialog open={invites != null} onOpenChange={() => {}}>
      <DialogContent
        className="max-w-xs sm:max-w-md"
        hideClose
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <button
          type="button"
          onClick={handleSignOut}
          aria-label={t("accountSignOut")}
          title={t("accountSignOut")}
          className="absolute end-3 top-3 rounded-md p-1 text-[var(--color-text-dim)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
        >
          <X className="h-4 w-4" />
        </button>
        <DialogHeader>
          <DialogTitle>{t("accountPendingInviteTitle")}</DialogTitle>
          <DialogDescription>
            {t("accountPendingInviteDescription")}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-2 space-y-3 text-sm">
          {!claimName && (
            <label className="block text-xs text-[var(--color-text)]">
              <span className="mb-1 block font-medium">
                {t("accountYourName")}
              </span>
              <Input
                data-testid="pending-invite-name"
                type="text"
                value={enteredName}
                onChange={(e) => setEnteredName(e.target.value)}
                placeholder={t("accountNamePlaceholder")}
                maxLength={200}
                autoComplete="name"
                className="h-[44px] sm:h-9"
                autoFocus
              />
            </label>
          )}
          {(invites ?? []).map((invite) => (
            <div
              key={invite.invite_id}
              className="space-y-2 rounded-lg border border-[var(--color-border)] p-3"
            >
              <p dir="auto" className="text-[var(--color-text)]">
                {withNodes(t("accountPendingInviteFrom"), {
                  inviter: (
                    <bdi>
                      {invite.inviter_name ?? t("accountInviteYourTeammate")}
                    </bdi>
                  ),
                  company: (
                    <strong>
                      <bdi>{invite.company_name}</bdi>
                    </strong>
                  ),
                })}
              </p>
              <Button
                type="button"
                className="h-[44px] w-full sm:h-9"
                disabled={!name || busyId != null}
                onClick={() => void join(invite)}
              >
                {busyId === invite.invite_id
                  ? t("accountInviteJoining")
                  : t("accountInviteJoinCompany", {
                      company: invite.company_name,
                    })}
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            className="h-[44px] w-full sm:h-9"
            disabled={busyId != null}
            onClick={() => void createOwn()}
          >
            {busyId === CREATE_OWN
              ? t("accountPendingInviteCreatingOwn")
              : t("accountPendingInviteCreateOwn")}
          </Button>
          {err && (
            <p
              role="alert"
              dir="auto"
              className="rounded bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {err}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
