import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { Suspense, lazy, useMemo, useState, type FC } from "react";
import { CheckCircle2, Sparkles, UserCog } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { useCurrentChatActor } from "@/hooks/useChatActor";
import { detectDir } from "@/lib/detectDir";
import {
  useCreateMyProvider,
  useMyProviders,
  type MyProvider,
} from "@/lib/myProviders";
import {
  providerProposalFromArgs,
  type ProposedRole,
  type ProviderProposal,
} from "@/lib/proposeProvider";
import { t, withNodes } from "@/i18n";

const ProposedRoles = lazy(
  () => import("@/components/assistant-ui/ProposedRoles"),
);

export const ProviderProposalCard: FC<{
  toolCallId: string;
  args: unknown;
}> = ({ toolCallId, args }) => {
  const proposal = useMemo(() => providerProposalFromArgs(args), [args]);
  if (proposal === null) return null;
  return <ProposalCard toolCallId={toolCallId} proposal={proposal} />;
};

function ProposalCard({
  toolCallId,
  proposal,
}: {
  toolCallId: string;
  proposal: ProviderProposal;
}) {
  const actor = useCurrentChatActor();
  const providers = useMyProviders(proposal.slug);
  const create = useCreateMyProvider();
  const [roles, setRoles] = useState<ProposedRole[]>(proposal.roles);
  const known: MyProvider | undefined =
    providers.data?.find((p) => p.slug === proposal.slug) ?? create.data;

  // A koral of the person's that another proposal made: this proposal saves
  // its roles into it (the server changes nothing else of it).
  if (
    known &&
    known.client_request_id !== toolCallId &&
    proposal.roles.length > 0
  ) {
    return (
      <RolesUpdateCard
        toolCallId={toolCallId}
        provider={known}
        roles={roles}
        setRoles={setRoles}
        save={create}
      />
    );
  }
  if (known) return <CreatedCard provider={known} />;

  const submit = () =>
    create.mutate({
      slug: proposal.slug,
      display_name: proposal.displayName,
      ...(proposal.instructions !== null
        ? { instructions: proposal.instructions }
        : {}),
      ...(roles.length > 0 ? { roles } : {}),
      client_request_id: toolCallId,
    });

  return (
    <div
      role="group"
      aria-label={t("chatKoralProposedLabel")}
      className="my-2 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm"
    >
      <div className="flex flex-col gap-2.5 px-4 py-3">
        <div className="flex items-center gap-1.5 font-mono text-caption uppercase tracking-wider text-[var(--color-text-dim)]">
          <Sparkles size={12} aria-hidden />
          {t("chatKoralNew")}
        </div>
        <div
          dir={detectDir(proposal.displayName)}
          className="wrap-break-word text-[15px] font-medium"
        >
          {proposal.displayName}
        </div>
        <div className="text-sm text-[var(--color-text-dim)]">
          {withNodes(t("chatKoralSlug"), {
            slug: (
              <span
                data-testid="proposal-slug"
                className="font-mono text-[var(--color-text)]"
              >
                {proposal.slug}
              </span>
            ),
          })}
        </div>
        {proposal.instructions !== null ? (
          <details className="text-sm">
            <summary className="cursor-pointer text-[var(--color-text-dim)]">
              {t("chatKoralInstructions")}
            </summary>
            <pre
              dir={detectDir(proposal.instructions)}
              data-testid="proposal-instructions"
              className="mt-1 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-md border border-[var(--color-border)] bg-[var(--color-background)] p-2.5 font-sans text-[13px]"
            >
              {proposal.instructions}
            </pre>
          </details>
        ) : (
          <div className="text-sm text-[var(--color-text-dim)]">
            {t("chatKoralNoInstructions")}
          </div>
        )}
        {proposal.roles.length > 0 && (
          <Suspense fallback={null}>
            <ProposedRoles
              roles={roles}
              editable={actor.canAct && !create.isPending}
              onChange={setRoles}
            />
          </Suspense>
        )}
        {!actor.canAct && (
          <p className="text-[12px] text-amber-600">
            {t("chatKoralOwnerOnly")}
          </p>
        )}
        {create.error && (
          <div role="alert" className="text-sm">
            <p className="text-red-600">
              {create.error.detail ?? create.error.message}
            </p>
            <p className="text-[var(--color-text-dim)]">
              {t("chatKoralAskAgentFix")}
            </p>
          </div>
        )}
      </div>
      {actor.canAct && (
        <div className="flex justify-end gap-2 border-t border-[var(--color-border)] px-4 py-2.5">
          <Button
            size="sm"
            disabled={create.isPending || providers.isPending}
            onClick={submit}
          >
            {create.isPending ? t("chatKoralCreating") : t("chatKoralCreate")}
          </Button>
        </div>
      )}
    </div>
  );
}

function RolesUpdateCard({
  toolCallId,
  provider,
  roles,
  setRoles,
  save,
}: {
  toolCallId: string;
  provider: MyProvider;
  roles: ProposedRole[];
  setRoles: (roles: ProposedRole[]) => void;
  save: ReturnType<typeof useCreateMyProvider>;
}) {
  const actor = useCurrentChatActor();
  const saved = save.isSuccess;
  const submit = () =>
    save.mutate({
      slug: provider.slug,
      display_name: provider.display_name,
      roles,
      client_request_id: toolCallId,
    });
  return (
    <div
      role="group"
      aria-label={t("chatKoralRolesProposedLabel")}
      className="my-2 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm"
    >
      <div className="flex flex-col gap-2.5 px-4 py-3">
        <div className="flex items-center gap-1.5 font-mono text-caption uppercase tracking-wider text-[var(--color-text-dim)]">
          <UserCog size={12} aria-hidden />
          {t("chatKoralRolesChange")}
        </div>
        <div
          dir={detectDir(provider.display_name)}
          className="wrap-break-word text-[15px] font-medium"
        >
          {provider.display_name}
        </div>
        <div className="text-sm text-[var(--color-text-dim)]">
          {t("chatKoralRolesUpdateHint", { name: provider.display_name })}
        </div>
        <Suspense fallback={null}>
          <ProposedRoles
            roles={roles}
            editable={actor.canAct && !save.isPending && !saved}
            onChange={setRoles}
          />
        </Suspense>
        {!actor.canAct && (
          <p className="text-[12px] text-amber-600">
            {t("chatKoralRolesOwnerOnly")}
          </p>
        )}
        {save.error && (
          <div role="alert" className="text-sm">
            <p className="text-red-600">
              {save.error.detail ?? save.error.message}
            </p>
            <p className="text-[var(--color-text-dim)]">
              {t("chatKoralAskAgentFix")}
            </p>
          </div>
        )}
        {saved && (
          <div
            role="status"
            className="flex items-center gap-1.5 text-sm font-medium"
          >
            <CheckCircle2
              className="h-4 w-4 text-[var(--color-success)]"
              aria-hidden
            />
            {t("chatKoralRolesSaved")}
          </div>
        )}
      </div>
      {actor.canAct && !saved && (
        <div className="flex justify-end gap-2 border-t border-[var(--color-border)] px-4 py-2.5">
          <Button
            size="sm"
            disabled={save.isPending || roles.length === 0}
            onClick={submit}
          >
            {save.isPending
              ? t("chatKoralSavingRoles")
              : t("chatKoralSaveRoles")}
          </Button>
        </div>
      )}
    </div>
  );
}

function CreatedCard({ provider }: { provider: MyProvider }) {
  return (
    <div
      role="group"
      aria-label={t("chatKoralCreatedLabel")}
      className="my-2 flex flex-col gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-[13px]"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <CheckCircle2
          className="h-4 w-4 text-[var(--color-success)]"
          aria-hidden
        />
        <span className="font-medium">{t("chatKoralCreated")}</span>
        <span dir={detectDir(provider.display_name)} className="truncate">
          {provider.display_name}
        </span>
      </div>
      <div
        data-testid="koral-sign-in"
        className="text-sm text-[var(--color-text-dim)]"
      >
        {provider.sign_in_ready
          ? withNodes(t("chatKoralReadyOpen"), {
              link: (
                <a
                  href={provider.web_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--color-accent)] hover:underline"
                >
                  {t("chatKoralOpen", { name: provider.display_name })}
                </a>
              ),
            })
          : t("chatKoralSettingUpSignIn")}
      </div>
    </div>
  );
}

export const ProviderProposalToolUI: ToolCallMessagePartComponent = (part) =>
  part.isError === true ? null : (
    <ProviderProposalCard toolCallId={part.toolCallId} args={part.args} />
  );
