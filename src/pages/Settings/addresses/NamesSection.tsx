import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { t } from "@/i18n";
import {
  isValidName,
  useAddName,
  useDeleteName,
  useMakeNameMain,
  useNames,
  type AddressName,
  type Owner,
  type Refusal,
} from "@/lib/addresses";

import { refusalText } from "./refusalText";

/** A name that app addresses still use: the second step of its delete. */
interface InUse {
  name: string;
  addresses: string[];
}

function NameRow({
  owner,
  row,
  onInUse,
  onError,
}: {
  owner: Owner;
  row: AddressName;
  onInUse: (v: InUse) => void;
  onError: (e: Refusal | null) => void;
}) {
  const makeMain = useMakeNameMain(owner);
  const del = useDeleteName(owner);
  const busy = makeMain.isPending || del.isPending;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
      <span className="min-w-0 flex-1">
        <code dir="ltr" translate="no" className="text-sm">
          {row.name}
        </code>
        {row.main && (
          <span className="ms-2 rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-caption font-medium text-[var(--color-text-muted)]">
            {t("settingsAddrNameMain")}
          </span>
        )}
        {row.address && (
          <a
            href={row.address}
            dir="ltr"
            translate="no"
            className="block truncate text-xs text-[var(--color-text-muted)] hover:underline"
          >
            {row.address}
          </a>
        )}
      </span>
      {!row.main && (
        <span className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="pointer-coarse:h-[44px]"
            disabled={busy}
            onClick={() => {
              onError(null);
              makeMain.mutate(row.name, { onError });
            }}
          >
            {t("settingsAddrNameMakeMain")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="pointer-coarse:h-[44px]"
            disabled={busy}
            onClick={() => {
              onError(null);
              del.mutate(
                { name: row.name, confirm: false },
                {
                  onError: (e) => {
                    if (e.code === "name_in_use" && e.addresses?.length) {
                      onInUse({ name: row.name, addresses: e.addresses });
                    } else onError(e);
                  },
                },
              );
            }}
          >
            {t("settingsAddrNameDelete")}
          </Button>
        </span>
      )}
    </li>
  );
}

function DeleteInUseDialog({
  owner,
  inUse,
  onClose,
}: {
  owner: Owner;
  inUse: InUse | null;
  onClose: () => void;
}) {
  const del = useDeleteName(owner);
  return (
    <Dialog open={inUse !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {inUse && (
          <>
            <DialogHeader>
              <DialogTitle>
                {t("settingsAddrNameDeleteTitle", { name: inUse.name })}
              </DialogTitle>
              <DialogDescription>
                {t("settingsAddrNameDeleteInUse", { name: inUse.name })}
              </DialogDescription>
            </DialogHeader>
            <ul className="my-3 flex max-h-48 flex-col gap-0.5 overflow-y-auto text-xs">
              {inUse.addresses.map((host) => (
                <li key={host}>
                  <code dir="ltr" translate="no" className="break-all">
                    {host}
                  </code>
                </li>
              ))}
            </ul>
            {del.error && (
              <p
                role="alert"
                className="mb-2 text-xs text-[var(--color-destructive)]"
              >
                {refusalText(del.error)}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                {t("settingsAddrCancel")}
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={del.isPending}
                onClick={() =>
                  del.mutate(
                    { name: inUse.name, confirm: true },
                    { onSuccess: onClose },
                  )
                }
              >
                {t("settingsAddrNameDeleteConfirm")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** A provider's or a tenant's names: add, choose the main one, delete
 * (with the app addresses that use it, after a warning). */
export function NamesSection({ owner }: { owner: Owner }) {
  const names = useNames(owner);
  const add = useAddName(owner);
  const inputId = useId();
  const [draft, setDraft] = useState("");
  const [rowError, setRowError] = useState<Refusal | null>(null);
  const [inUse, setInUse] = useState<InUse | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const candidate = draft.trim().toLowerCase();
  const valid = isValidName(candidate);

  return (
    <section
      aria-labelledby={`${inputId}-title`}
      className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
    >
      <h2 id={`${inputId}-title`} className="text-sm font-medium">
        {t("settingsAddrNamesTitle")}
      </h2>
      <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
        {owner.kind === "provider"
          ? t("settingsAddrProviderNamesIntro")
          : t("settingsAddrTeamNamesIntro")}
      </p>

      {names.isPending && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("settingsAddrNamesLoading")}
        </p>
      )}
      {names.isError && (
        <div role="alert" className="mt-3 flex items-center gap-2 text-xs">
          <span className="text-[var(--color-destructive)]">
            {t("settingsAddrNamesLoadFailed")}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="pointer-coarse:h-[44px]"
            onClick={() => names.refetch()}
          >
            {t("retry")}
          </Button>
        </div>
      )}
      {names.data && (
        <ul className="mt-2 divide-y divide-[var(--color-border)]">
          {names.data.map((row) => (
            <NameRow
              key={row.name}
              owner={owner}
              row={row}
              onInUse={setInUse}
              onError={setRowError}
            />
          ))}
        </ul>
      )}
      {rowError && (
        <p
          role="alert"
          className="mt-1 text-xs text-[var(--color-destructive)]"
        >
          {refusalText(rowError)}
        </p>
      )}

      <form
        className="mt-3 flex flex-col gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          setAdded(null);
          add.mutate(candidate, {
            onSuccess: () => {
              setAdded(candidate);
              setDraft("");
            },
          });
        }}
      >
        <label htmlFor={inputId} className="text-xs font-medium">
          {t("settingsAddrNameAddLabel")}
        </label>
        <div className="flex items-center gap-2">
          <Input
            id={inputId}
            dir="ltr"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="w-56"
            placeholder={t("settingsAddrNameAddPlaceholder")}
            value={draft}
            onChange={(e) => {
              add.reset();
              setAdded(null);
              setDraft(e.target.value);
            }}
          />
          <Button
            type="submit"
            size="sm"
            className="pointer-coarse:h-[44px]"
            disabled={!valid || add.isPending}
          >
            {t("settingsAddrNameAdd")}
          </Button>
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">
          {t("settingsAddrNameRule")}
        </p>
        {add.error && (
          <p role="alert" className="text-xs text-[var(--color-destructive)]">
            {refusalText(add.error)}
          </p>
        )}
        {added && !add.error && (
          <p role="status" className="text-xs text-[var(--color-text-muted)]">
            {t("settingsAddrNameAdded", { name: added })}
          </p>
        )}
      </form>

      <DeleteInUseDialog
        owner={owner}
        inUse={inUse}
        onClose={() => setInUse(null)}
      />
    </section>
  );
}
