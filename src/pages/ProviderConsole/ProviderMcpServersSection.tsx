// Remote MCP servers the provider gives every one of its teams
// (identity's /api/me/provider/mcp-servers). The URL is
// fixed once saved; the token is write-only (the answer says has_token).
// "Send the signed-in user" (send_user) makes each tool call carry identity's
// signed user assertion for that server; only the provider's own servers have it.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ApiError } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { t } from "@/i18n";

import type {
  McpServer,
  McpServerCreate,
  McpServers,
  ProviderClient,
} from "./providerApi";

const serversKey = ["provider-console", "mcp-servers"] as const;

// A visible label above each add-form field (a placeholder is not a label).
const FIELD = "grid gap-1 text-caption text-[var(--color-text-dim)]";

function ServerRow({
  server,
  client,
  disabled,
  onChanged,
}: {
  server: McpServer;
  client: ProviderClient;
  disabled: boolean;
  onChanged: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const toggle = useMutation<McpServer, ApiError, boolean>({
    mutationFn: (enabled) => client.updateMcpServer(server.id, { enabled }),
    onSuccess: onChanged,
  });
  const remove = useMutation<void, ApiError, void>({
    mutationFn: () => client.deleteMcpServer(server.id),
    onSuccess: onChanged,
  });
  const sendUser = useMutation<McpServer, ApiError, boolean>({
    mutationFn: (send_user) => client.updateMcpServer(server.id, { send_user }),
    onSuccess: onChanged,
  });
  const busy =
    disabled || toggle.isPending || remove.isPending || sendUser.isPending;
  const failure = toggle.error ?? sendUser.error ?? remove.error;
  return (
    <li
      className="py-2 text-xs"
      data-testid={`provider-mcp-server-${server.slug}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <code className="font-medium" dir="ltr">
            {server.slug}
          </code>{" "}
          <span
            className="break-words text-[var(--color-text-muted)]"
            dir="auto"
          >
            {server.description}
          </span>
          <code
            className="block truncate text-caption text-[var(--color-text-muted)]"
            dir="ltr"
          >
            {server.url}
          </code>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 pointer-coarse:min-h-[44px]">
            <input
              type="checkbox"
              checked={server.enabled}
              disabled={busy}
              onChange={(e) => toggle.mutate(e.target.checked)}
            />
            {t("consoleMcpEnabled")}
          </label>
          <label
            className="flex cursor-pointer items-center gap-1.5 pointer-coarse:min-h-[44px]"
            title={t("consoleMcpSendUserHint")}
          >
            <input
              type="checkbox"
              checked={server.send_user}
              disabled={busy}
              onChange={(e) => sendUser.mutate(e.target.checked)}
            />
            {t("consoleMcpSendUser")}
          </label>
          {confirmDelete ? (
            <Button
              type="button"
              size="sm"
              className="pointer-coarse:min-h-[44px]"
              variant="destructive"
              disabled={busy}
              onClick={() => remove.mutate()}
            >
              {t("consoleFileConfirmDelete")}
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              className="pointer-coarse:min-h-[44px]"
              variant="ghost"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              {t("consoleFileDelete")}
            </Button>
          )}
        </div>
      </div>
      {failure && (
        <p role="alert" className="mt-1 text-[var(--color-destructive)]">
          {failure.detail ?? failure.message}
        </p>
      )}
    </li>
  );
}

export function ProviderMcpServersSection({
  client,
  disabled = false,
}: {
  client: ProviderClient;
  disabled?: boolean;
}) {
  const qc = useQueryClient();
  const servers = useQuery<McpServers, ApiError>({
    queryKey: serversKey,
    queryFn: () => client.listMcpServers(),
    retry: false,
  });
  const refresh = () => void qc.invalidateQueries({ queryKey: serversKey });
  const [slug, setSlug] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [token, setToken] = useState("");
  const create = useMutation<McpServer, ApiError, McpServerCreate>({
    mutationFn: (body) => client.createMcpServer(body),
    onSuccess: () => {
      setSlug("");
      setUrl("");
      setDescription("");
      setToken("");
      refresh();
    },
  });

  return (
    <section
      data-testid="provider-mcp-servers"
      className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
    >
      <h2 className="text-sm font-medium">{t("consoleMcpTitle")}</h2>
      <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
        {t("consoleMcpIntro")}
      </p>
      {servers.isError && (
        <p className="mt-3 text-xs text-[var(--color-destructive)]">
          {servers.error.detail ?? servers.error.message}
        </p>
      )}
      {servers.data && servers.data.servers.length === 0 && (
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {t("consoleMcpNone")}
        </p>
      )}
      {servers.data && servers.data.servers.length > 0 && (
        <ul className="mt-2 divide-y divide-[var(--color-border)]">
          {servers.data.servers.map((s) => (
            <ServerRow
              key={s.id}
              server={s}
              client={client}
              disabled={disabled}
              onChanged={refresh}
            />
          ))}
        </ul>
      )}
      <h3 className="mt-4 text-xs font-medium">{t("consoleMcpAddTitle")}</h3>
      <form
        className="mt-2 grid gap-2 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate({
            slug: slug.trim(),
            url: url.trim(),
            description: description.trim(),
            auth: token.trim() ? "bearer" : "none",
            token: token.trim() || null,
            allowed_tools: null,
            enabled: true,
            send_user: false,
          });
        }}
      >
        <label className={FIELD}>
          {t("consoleMcpSlug")}
          <Input
            name="mcp-slug"
            placeholder={t("consoleMcpSlugPlaceholder")}
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            required
          />
        </label>
        <label className={FIELD}>
          {t("consoleMcpUrl")}
          <Input
            name="mcp-url"
            placeholder={t("consoleMcpUrlPlaceholder")}
            dir="ltr"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
        </label>
        <label className={FIELD}>
          {t("consoleMcpDescription")}
          <Input
            name="mcp-description"
            dir="auto"
            autoComplete="off"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label className={FIELD}>
          {t("consoleMcpToken")}
          <Input
            name="mcp-token"
            type="password"
            autoComplete="off"
            spellCheck={false}
            dir="ltr"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
        </label>
        <div className="sm:col-span-2">
          <Button
            type="submit"
            size="sm"
            className="pointer-coarse:min-h-[44px]"
            disabled={
              disabled || create.isPending || !slug.trim() || !url.trim()
            }
          >
            {create.isPending ? t("consoleSaving") : t("consoleMcpAdd")}
          </Button>
          {create.error && (
            <p
              role="alert"
              className="mt-2 text-xs text-[var(--color-destructive)]"
            >
              {create.error.detail ?? create.error.message}
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
