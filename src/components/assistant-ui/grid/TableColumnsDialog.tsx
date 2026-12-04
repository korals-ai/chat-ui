import { useMemo, useState } from "react";
import type { GridApi } from "ag-grid-community";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/Dialog";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

type ColumnItem = {
  colId: string;
  name: string;
  visible: boolean;
  locked: boolean;
};

function readColumns(api: GridApi): ColumnItem[] {
  return api.getAllGridColumns().map((column) => {
    const definition = column.getColDef();
    return {
      colId: column.getColId(),
      name: definition.headerName ?? column.getColId(),
      visible: column.isVisible(),
      locked: definition.lockVisible === true,
    };
  });
}

/** Column chooser for an assistant table. */
export default function TableColumnsDialog({
  api,
  open,
  onOpenChange,
  dir,
}: {
  api: GridApi;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dir: "rtl" | "ltr";
}) {
  const [items, setItems] = useState<ColumnItem[]>(() => readColumns(api));
  const allChecked = useMemo(
    () =>
      items.length > 0 && items.every((item) => item.visible || item.locked),
    [items],
  );

  const toggle = (item: ColumnItem) => {
    if (item.locked) return;
    api.setColumnsVisible([item.colId], !item.visible);
    setItems((current) =>
      current.map((entry) =>
        entry.colId === item.colId
          ? { ...entry, visible: !entry.visible }
          : entry,
      ),
    );
  };

  const toggleAll = () => {
    const next = !allChecked;
    const colIds = items
      .filter((item) => !item.locked)
      .map((item) => item.colId);
    api.setColumnsVisible(colIds, next);
    setItems((current) =>
      current.map((item) => (item.locked ? item : { ...item, visible: next })),
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir={dir}
        aria-describedby={undefined}
        className="max-w-sm"
      >
        <DialogTitle className="mb-3 pe-6">
          {t("tableAiColumnsTitle")}
        </DialogTitle>
        <div className="max-h-[60vh] overflow-y-auto">
          <label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1.5 text-sm hover:bg-[var(--color-surface-2)]">
            <input
              type="checkbox"
              checked={allChecked}
              onChange={toggleAll}
              aria-label={t("tableAiColumnsAll")}
            />
            <span>{t("tableAiColumnsAll")}</span>
          </label>
          {items.map((item) => (
            <label
              key={item.colId}
              className={cn(
                "flex items-center gap-2 rounded px-1 py-1.5 text-sm",
                item.locked
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer hover:bg-[var(--color-surface-2)]",
              )}
            >
              <input
                type="checkbox"
                checked={item.visible}
                disabled={item.locked}
                onChange={() => toggle(item)}
                aria-label={item.name}
              />
              <span>{item.name}</span>
            </label>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
