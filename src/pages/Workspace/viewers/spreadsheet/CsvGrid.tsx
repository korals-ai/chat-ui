import { useCallback, useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";

import { t } from "@/i18n";
import { api } from "@/lib/api";
import { newPollGuard, pollFileContent } from "@/lib/backgroundPoll";
import { isEditable } from "@/lib/fileAccess";
import { shouldPollNow } from "@/lib/idlePresence";
import type { FileNode } from "@/types";

import ViewerError, { type ViewerAction } from "../ViewerError";
import ViewOnlyNotice from "../ViewOnlyNotice";
import { valuesToGrid, type Pos, type Selection } from "./model";
import SheetTable from "./SheetTable";

type Row = (string | number | boolean | null)[];

export default function CsvGrid({ file }: { file: FileNode }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [editing, setEditing] = useState<Pos | null>(null);
  const [editValue, setEditValue] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorAction, setErrorAction] = useState<ViewerAction>("open");
  const savingRef = useRef(false);
  const notFoundRef = useRef(false);
  const pollGuardRef = useRef(newPollGuard());

  const load = useCallback(
    async (fetchContent: (path: string) => Promise<Response | null>) => {
      try {
        const r = await fetchContent(file.path);
        if (!r) return;
        const wb = XLSX.read(await r.text(), { type: "string" });
        const first = wb.SheetNames[0];
        const ws = first ? wb.Sheets[first] : undefined;
        setRows(
          ws
            ? XLSX.utils.sheet_to_json<Row>(ws, { header: 1, defval: null })
            : [],
        );
        setError(null);
        notFoundRef.current = false;
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        setErrorAction("open");
        setError(message);
        notFoundRef.current = message === "HTTP 404";
      }
    },
    [file.path],
  );

  useEffect(() => {
    notFoundRef.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(api.fetchFileContent);
  }, [load]);

  useEffect(() => {
    const id = setInterval(() => {
      if (!shouldPollNow()) return;
      if (!editing && !savingRef.current && !selection && !notFoundRef.current)
        void load((path) => pollFileContent(path, pollGuardRef.current));
    }, 2000);
    return () => clearInterval(id);
  }, [editing, selection, load]);

  const commit = useCallback(
    async (pos: Pos, value: string) => {
      savingRef.current = true;
      setIsSaving(true);
      try {
        const next = rows.map((row, r) =>
          r === pos.row
            ? Array.from(
                { length: Math.max(row.length, pos.col + 1) },
                (_, c) => (c === pos.col ? value : (row[c] ?? null)),
              )
            : row,
        );
        setRows(next);
        const out = XLSX.utils.aoa_to_sheet(next);
        const outWb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(outWb, out);
        await api.saveFileContent(
          file.path,
          XLSX.write(outWb, { bookType: "csv", type: "string" }) as string,
        );
        setError(null);
      } catch (e) {
        setErrorAction("save");
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        savingRef.current = false;
        setIsSaving(false);
      }
    },
    [rows, file.path],
  );

  const grid = valuesToGrid(file.name, rows);

  const editable = isEditable(file);
  const startEdit = (pos: Pos) => {
    if (!editable) return;
    setEditing(pos);
    setEditValue(grid.rows[pos.row]?.[pos.col]?.text ?? "");
  };

  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!editing) return;
    const { row, col } = editing;
    if (e.key === "Escape") {
      e.preventDefault();
      setEditing(null);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      void commit(editing, editValue).then(() => setEditing(null));
      if (e.key === "Enter" && row + 1 < grid.rows.length)
        startEdit({ row: row + 1, col });
      else setEditing(null);
    }
  };

  if (error)
    return (
      <ViewerError message={error} path={file.path} action={errorAction} />
    );

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--color-background)]">
      {!editable && <ViewOnlyNotice path={file.path} />}
      {isSaving && (
        <div className="shrink-0 border-b border-[var(--color-border)] bg-blue-900/20 px-2 py-1 text-xs text-blue-300">
          {t("viewersSaving")}
        </div>
      )}
      <SheetTable
        grid={grid}
        selection={selection}
        editing={editing}
        editValue={editValue}
        onSelect={(pos, extend) => {
          setEditing(null);
          setSelection((prev) =>
            extend && prev
              ? { anchor: prev.anchor, focus: pos }
              : { anchor: pos, focus: pos },
          );
        }}
        onEdit={startEdit}
        onEditValue={setEditValue}
        onEditKeyDown={handleEditKeyDown}
        onEditBlur={() => setEditing(null)}
      />
    </div>
  );
}
