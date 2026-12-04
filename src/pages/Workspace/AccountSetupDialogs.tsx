import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";

import {
  ensureCompany,
  pendingInvitesOf,
  phoneRefusalOf,
  type AwaitingInvite,
  type PhoneRefusal,
} from "@/auth/authActions";
import { useApiClient } from "@/auth/apiClient";
import CompanyDetailsDialog from "@/auth/CompanyDetailsDialog";
import PendingInviteDialog from "@/auth/PendingInviteDialog";
import PhoneStepDialog from "@/auth/PhoneStepDialog";

// A signed-in caller with no workspace yet gets one (ensureCompany), unless
// the sign-up is refused: a phone platform's refusal opens the phone step,
// invites to the caller's email open the invite choice. A workspace whose
// terms are not accepted yet asks for them.
export function AccountSetupDialogs({
  needsCompany,
  needsTerms,
  onAccountChanged,
}: {
  // Signed in, and /api/me answered 409: no workspace yet.
  needsCompany: boolean;
  needsTerms: boolean;
  // A workspace was made or joined: /api/me is read again.
  onAccountChanged: () => void;
}) {
  const auth = useAuth();
  const apiClient = useApiClient();
  // A phone platform refused the sign-up: the phone step owns it from here.
  const [phoneRefusal, setPhoneRefusal] = useState<PhoneRefusal | null>(null);
  // The sign-up was refused for invites to the caller's email: they join
  // one, or choose a workspace of their own (kept for the phone step's
  // repeat of the sign-up).
  const [pendingInvites, setPendingInvites] = useState<AwaitingInvite[] | null>(
    null,
  );
  const [ownWorkspaceChosen, setOwnWorkspaceChosen] = useState(false);
  const createOwnWorkspace = async () => {
    setOwnWorkspaceChosen(true);
    try {
      await ensureCompany(apiClient, auth.user?.id_token, true);
    } catch (e) {
      const refusal = phoneRefusalOf(e);
      if (!refusal) throw e;
      setPendingInvites(null);
      setPhoneRefusal(refusal);
      return;
    }
    setPendingInvites(null);
    onAccountChanged();
  };

  useEffect(() => {
    if (!needsCompany) return;
    void ensureCompany(apiClient, auth.user?.id_token).then(
      () => onAccountChanged(),
      (e: unknown) => {
        const invites = pendingInvitesOf(e);
        if (invites) {
          setPendingInvites(invites);
          return;
        }
        const refusal = phoneRefusalOf(e);
        if (refusal) setPhoneRefusal(refusal);
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsCompany]);

  return (
    <>
      <CompanyDetailsDialog open={needsTerms} onOpenChange={() => {}} />
      <PhoneStepDialog
        refusal={phoneRefusal}
        ignorePendingInvites={ownWorkspaceChosen}
        onSignedUp={() => {
          setPhoneRefusal(null);
          onAccountChanged();
        }}
        onInvited={(invites) => {
          setPhoneRefusal(null);
          setPendingInvites(invites);
        }}
      />
      <PendingInviteDialog
        invites={pendingInvites}
        onJoined={() => {
          setPendingInvites(null);
          onAccountChanged();
        }}
        onCreateOwn={createOwnWorkspace}
      />
    </>
  );
}
