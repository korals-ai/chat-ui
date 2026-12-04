// One layer of instruction files (a provider's, or the platform's on the
// staff site): the file list with its editor and history, and the add form.
// The provider console and the staff site's pages share it; each passes the
// door's file calls.
import { useEffect, useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { t, withNodes } from "@/i18n";

import type { ApiError } from "@/api/client";

import { ProviderFileHistory } from "./ProviderFileHistory";
import { providerFilePathProblem } from "./providerFilePath";
import {
  historyKey,
  type InstructionFilesClient,
} from "./instructionFilesClient";
import type { ProviderFileContent, ProviderFileMeta } from "./providerApi";

const NEW_PATH_PLACEHOLDER = "AGENTS.md";
const CODE = {
  md: ".md",
  agents: "AGENTS.md",
  tone: "10-tone.md",
  claude: "CLAUDE.md",
  dot: ".",
  underscore: "_",
  dash: "-",
  skillsDir: ".claude/skills/<name>/",
  skillExample: ".claude/skills/example/SKILL.md",
} as const;

const filesKey = (scope: readonly string[]) => [...scope, "files"] as const;
const contentKey = (scope: readonly string[], path: string) =>
  [...scope, "content", path] as const;

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

interface InstructionFilesProps {
  files: InstructionFilesClient;
  disabled: boolean;
  /** Called when a call answers 401: the door's credential is gone. */
  onUnauthorized?: () => void;
}

export function InstructionFiles({
  files: client,
  disabled,
  onUnauthorized,
}: InstructionFilesProps) {
  const qc = useQueryClient();
  const scope = client.scope;

  const [openPath, setOpenPath] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [newPath, setNewPath] = useState("");
  const [newContent, setNewContent] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [editorEpoch, setEditorEpoch] = useState(0);

  const files = useQuery<ProviderFileMeta[], ApiError>({
    queryKey: filesKey(scope),
    queryFn: () => client.listFiles(),
    retry: false,
  });

  const content = useQuery<ProviderFileContent, ApiError>({
    queryKey: openPath ? contentKey(scope, openPath) : [...scope, "content"],
    queryFn: () => client.fileContent(openPath!),
    enabled: !!openPath,
    retry: false,
  });

  function afterWrite(msg: string) {
    setNotice(msg);
    void qc.invalidateQueries({ queryKey: filesKey(scope) });
  }

  const save = useMutation<void, ApiError, { path: string; content: string }>({
    mutationFn: ({ path, content: c }) => client.putFile(path, c),
    onSuccess: (_r, vars) => {
      afterWrite(t("consoleFileSaved", { path: vars.path }));
      void qc.invalidateQueries({ queryKey: contentKey(scope, vars.path) });
      void qc.invalidateQueries({ queryKey: historyKey(scope, vars.path) });
    },
  });

  const create = useMutation<void, ApiError, void>({
    mutationFn: () => client.putFile(newPath.trim(), newContent),
    onSuccess: () => {
      afterWrite(t("consoleFileCreated", { path: newPath.trim() }));
      setNewPath("");
      setNewContent("");
    },
  });

  const del = useMutation<void, ApiError, string>({
    mutationFn: (path) => client.deleteFile(path),
    onSuccess: (_r, path) => {
      afterWrite(t("consoleFileDeleted", { path }));
      setConfirmDelete(null);
      if (openPath === path) setOpenPath(null);
    },
  });

  async function afterRestore(path: string, seq: number) {
    afterWrite(t("consoleFileRestored", { path, seq }));
    await Promise.all([
      qc.invalidateQueries({ queryKey: contentKey(scope, path) }),
      qc.invalidateQueries({ queryKey: historyKey(scope, path) }),
    ]);
    setEditorEpoch((n) => n + 1);
  }

  const newPathProblem = newPath.trim()
    ? providerFilePathProblem(newPath.trim())
    : null;
  const newPathId = useId();
  const newContentId = useId();

  const busy = disabled || save.isPending || create.isPending || del.isPending;

  const unauthorized = [
    files.error,
    content.error,
    save.error,
    create.error,
    del.error,
  ].some((e) => e?.status === 401);
  useEffect(() => {
    if (unauthorized) onUnauthorized?.();
  }, [unauthorized, onUnauthorized]);
  const writeError = save.error ?? create.error ?? del.error;

  return (
    <>
      <section className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <h2 className="text-sm font-medium">{t("files")}</h2>
        <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
          {withNodes(t("consoleFilesIntro"), {
            md: <code>{CODE.md}</code>,
            agents: <code>{CODE.agents}</code>,
            skillsDir: <code>{CODE.skillsDir}</code>,
          })}
        </p>

        {files.isLoading && (
          <p className="mt-3 text-xs text-[var(--color-text-muted)]">
            {t("consoleFilesLoading")}
          </p>
        )}
        {files.isError && (
          <p className="mt-3 text-xs text-red-600">
            {files.error.detail ?? files.error.message}
          </p>
        )}
        {files.data && files.data.length === 0 && (
          <p className="mt-3 text-xs text-[var(--color-text-muted)]">
            {t("consoleFilesEmpty")}
          </p>
        )}

        {files.data && files.data.length > 0 && (
          <ul className="mt-3 divide-y divide-[var(--color-border)]">
            {files.data.map((f) => (
              <li
                key={f.path}
                data-testid={`file-row-${f.path}`}
                className="flex items-center justify-between gap-3 py-2"
              >
                <div className="min-w-0">
                  <code className="block truncate text-xs font-medium">
                    {f.path}
                  </code>
                  <span className="text-caption text-[var(--color-text-muted)]">
                    {t("consoleFileMeta", {
                      size: formatSize(f.size),
                      when: new Date(f.updated_at).toLocaleString(),
                    })}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => {
                      setNotice(null);
                      setConfirmDelete(null);
                      setOpenPath(f.path);
                    }}
                  >
                    {openPath === f.path
                      ? t("consoleFileEditing")
                      : t("consoleFileOpen")}
                  </Button>
                  {confirmDelete === f.path ? (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={busy}
                      onClick={() => {
                        setNotice(null);
                        del.mutate(f.path);
                      }}
                    >
                      {t("consoleFileConfirmDelete")}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => setConfirmDelete(f.path)}
                    >
                      {t("consoleFileDelete")}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {openPath && (
          <div className="mt-4">
            <h3 className="text-xs font-medium">
              {withNodes(t("consoleFileEditingPath"), {
                path: <code>{openPath}</code>,
              })}
            </h3>
            {content.isLoading ? (
              <p className="mt-2 text-xs text-[var(--color-text-muted)]">
                {t("consoleFileLoadingContent")}
              </p>
            ) : content.isError ? (
              <p className="mt-2 text-xs text-red-600">
                {content.error.detail ?? content.error.message}
              </p>
            ) : content.data ? (
              <FileEditor
                key={`${openPath}:${editorEpoch}`}
                path={openPath}
                initialContent={content.data.content}
                saving={save.isPending}
                disabled={busy}
                onSave={(c) => {
                  setNotice(null);
                  save.mutate({ path: openPath, content: c });
                }}
                onClose={() => setOpenPath(null)}
              />
            ) : null}
            <ProviderFileHistory
              files={client}
              path={openPath}
              disabled={busy}
              onRestored={(seq) => void afterRestore(openPath, seq)}
            />
          </div>
        )}
      </section>

      <section className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <h2 className="text-sm font-medium">{t("consoleAddFileTitle")}</h2>
        <p className="mt-0.5 text-caption text-[var(--color-text-muted)]">
          {withNodes(t("consoleAddFileHelp"), {
            md: <code>{CODE.md}</code>,
            dot: <code>{CODE.dot}</code>,
            underscore: <code>{CODE.underscore}</code>,
            dash: <code>{CODE.dash}</code>,
            agents: <code>{CODE.agents}</code>,
            tone: <code>{CODE.tone}</code>,
            claude: <code>{CODE.claude}</code>,
            skillsDir: <code>{CODE.skillsDir}</code>,
            skillExample: <code>{CODE.skillExample}</code>,
          })}
        </p>
        <form
          className="mt-2 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            setNotice(null);
            create.mutate();
          }}
        >
          <label className="block" htmlFor={newPathId}>
            <span className="text-xs font-medium">
              {t("consoleAddFilePath")}
            </span>
            <Input
              id={newPathId}
              type="text"
              aria-label={t("consoleAddFilePath")}
              className="mt-1 w-full font-mono"
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              placeholder={NEW_PATH_PLACEHOLDER}
              required
            />
          </label>
          {newPathProblem && (
            <p role="alert" className="text-xs text-red-600">
              {newPathProblem}
            </p>
          )}
          <label className="block" htmlFor={newContentId}>
            <span className="text-xs font-medium">
              {t("consoleAddFileContent")}
            </span>
            <textarea
              id={newContentId}
              aria-label={t("consoleAddFileContentLabel")}
              className="mt-1 h-40 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-3 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              spellCheck={false}
            />
          </label>
          <Button
            type="submit"
            disabled={busy || !newPath.trim() || newPathProblem !== null}
          >
            {create.isPending ? t("consoleCreating") : t("consoleCreate")}
          </Button>
        </form>
      </section>

      {notice && (
        <div className="mt-4 rounded bg-green-50 px-3 py-2 text-xs text-green-700 dark:bg-green-950/40 dark:text-green-300">
          {notice}
        </div>
      )}
      {writeError && (
        <div className="mt-4 rounded bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {writeError.detail ?? writeError.message}
        </div>
      )}
    </>
  );
}

interface FileEditorProps {
  path: string;
  initialContent: string;
  saving: boolean;
  disabled: boolean;
  onSave: (content: string) => void;
  onClose: () => void;
}

function FileEditor({
  path,
  initialContent,
  saving,
  disabled,
  onSave,
  onClose,
}: FileEditorProps) {
  const [value, setValue] = useState(initialContent);
  return (
    <form
      className="mt-2 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(value);
      }}
    >
      <textarea
        aria-label={t("consoleFileContentOf", { path })}
        className="h-64 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-3 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        spellCheck={false}
      />
      <div className="flex items-center gap-2">
        <Button type="submit" disabled={disabled}>
          {saving ? t("consoleSaving") : t("consoleSave")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={disabled}
          onClick={onClose}
        >
          {t("consoleClose")}
        </Button>
      </div>
    </form>
  );
}
