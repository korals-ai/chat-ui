// "Edit as provider admin" on the empty chat: shortcuts into the same calls
// Settings → Provider makes (/api/me/provider/brand and the provider's
// AGENTS.md), shown only when /api/me says is_provider_admin. Identity
// checks the same rule on every write. "View as member" hides them; that is
// this browser's view only, never an auth change.
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { PencilIcon } from "lucide-react";
import { useAuth } from "react-oidc-context";

import type { ApiError } from "@/api/client";
import { freshAccessToken } from "@/auth/freshToken";
import { useMe } from "@/auth/useMe";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { t } from "@/i18n";
import { applyBrandOverride, content } from "@/lib/runtimeConfig";
import {
  makeMemberProviderClient,
  type ProviderClient,
  type ProviderFileContent,
} from "@/pages/ProviderConsole/providerApi";

import {
  BRAND_FIELDS,
  PERSONA_PATH,
  readViewAsMember,
  writeViewAsMember,
  type BrandField,
} from "./providerEditing";

// 44px tall on touch (minimum touch target), 8px apart, the house
// focus ring; hover and press raise the contrast above rest.
const EDIT_BUTTON =
  "ui-press inline-flex min-h-8 items-center gap-1.5 rounded-md px-2.5 text-caption text-[var(--color-text-dim)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] pointer-coarse:min-h-[44px] pointer-coarse:px-3";

export function ProviderEditBar({
  onBrandChanged,
}: {
  onBrandChanged: () => void;
}) {
  const me = useMe();
  const token = freshAccessToken(useAuth());
  const client = useMemo(() => makeMemberProviderClient(token), [token]);
  const [asMember, setAsMember] = useState(readViewAsMember);
  const [open, setOpen] = useState<BrandField | "persona" | null>(null);

  if (!me.data?.is_provider_admin) return null;

  const viewAsMember = (on: boolean) => {
    writeViewAsMember(on);
    setAsMember(on);
  };

  if (asMember) {
    return (
      <div className="mt-3 flex justify-center">
        <button
          type="button"
          className={EDIT_BUTTON}
          onClick={() => viewAsMember(false)}
        >
          {t("consoleEditShowControls")}
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="provider-edit-bar"
      role="group"
      aria-label={t("consoleEditBarLabel")}
      className="mt-3 flex flex-wrap items-center justify-center gap-2"
    >
      {BRAND_FIELDS.map((f) => (
        <button
          key={f.key}
          type="button"
          className={EDIT_BUTTON}
          onClick={() => setOpen(f)}
        >
          <PencilIcon className="size-3" aria-hidden />
          {t(f.label)}
        </button>
      ))}
      <button
        type="button"
        className={EDIT_BUTTON}
        onClick={() => setOpen("persona")}
      >
        <PencilIcon className="size-3" aria-hidden />
        {t("consoleEditPersona")}
      </button>
      <button
        type="button"
        className={EDIT_BUTTON}
        onClick={() => viewAsMember(true)}
      >
        {t("consoleEditViewAsMember")}
      </button>
      {open && open !== "persona" && (
        <BrandFieldDialog
          field={open}
          client={client}
          onClose={() => setOpen(null)}
          onSaved={() => {
            setOpen(null);
            onBrandChanged();
          }}
        />
      )}
      {open === "persona" && (
        <PersonaDialog client={client} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}

function BrandFieldDialog({
  field,
  client,
  onClose,
  onSaved,
}: {
  field: BrandField;
  client: ProviderClient;
  onClose: () => void;
  onSaved: () => void;
}) {
  const current = content()[field.key];
  const [value, setValue] = useState(
    Array.isArray(current) ? current.join("\n") : current,
  );
  const save = useMutation<void, ApiError, string>({
    mutationFn: async (raw) => {
      const next: string | string[] = field.lines
        ? raw
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
        : raw.trim();
      const brand = await client.getBrand();
      await client.putBrand({
        ...brand,
        content: { ...(brand.content ?? {}), [field.key]: next },
      });
      applyBrandOverride({ content: { [field.key]: next } });
    },
    onSuccess: onSaved,
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t(field.label)}</DialogTitle>
          <DialogDescription>
            {t(field.lines ? "consoleEditLinesHint" : "consoleEditBrandHint")}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(value);
          }}
        >
          <textarea
            aria-label={t(field.label)}
            dir="auto"
            className="h-32 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] sm:text-sm"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          {save.error && (
            <p
              role="alert"
              className="mt-2 text-xs text-[var(--color-destructive)]"
            >
              {save.error.detail ?? save.error.message}
            </p>
          )}
          <DialogFooter className="mt-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("consoleCancel")}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? t("consoleSaving") : t("consoleSave")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PersonaDialog({
  client,
  onClose,
}: {
  client: ProviderClient;
  onClose: () => void;
}) {
  const file = useQuery<ProviderFileContent | null, ApiError>({
    queryKey: ["provider-console", "persona"],
    queryFn: async () => {
      try {
        return await client.fileContent(PERSONA_PATH);
      } catch (e) {
        if ((e as ApiError).status === 404) return null;
        throw e;
      }
    },
    retry: false,
    staleTime: 0,
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("consoleEditPersona")}</DialogTitle>
          <DialogDescription>{t("consoleEditPersonaHint")}</DialogDescription>
        </DialogHeader>
        {file.isLoading && (
          <p className="text-xs text-[var(--color-text-muted)]">
            {t("loading")}
          </p>
        )}
        {file.error && (
          <p role="alert" className="text-xs text-[var(--color-destructive)]">
            {file.error.detail ?? file.error.message}
          </p>
        )}
        {file.isSuccess && (
          <PersonaEditor
            key={file.dataUpdatedAt}
            initial={file.data?.content ?? ""}
            client={client}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function PersonaEditor({
  initial,
  client,
  onClose,
}: {
  initial: string;
  client: ProviderClient;
  onClose: () => void;
}) {
  const [value, setValue] = useState(initial);
  const save = useMutation<void, ApiError, string>({
    mutationFn: (c) => client.putFile(PERSONA_PATH, c),
    onSuccess: onClose,
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(value);
      }}
    >
      <textarea
        aria-label={t("consoleFileContentOf", { path: PERSONA_PATH })}
        dir="auto"
        spellCheck={false}
        className="h-72 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-3 font-mono text-[16px] sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {save.error && (
        <p
          role="alert"
          className="mt-2 text-xs text-[var(--color-destructive)]"
        >
          {save.error.detail ?? save.error.message}
        </p>
      )}
      <DialogFooter className="mt-3">
        <Button type="button" variant="ghost" onClick={onClose}>
          {t("consoleCancel")}
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? t("consoleSaving") : t("consoleSave")}
        </Button>
      </DialogFooter>
    </form>
  );
}
