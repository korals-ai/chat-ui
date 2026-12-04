import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { t } from "@/i18n";
import {
  recordValues,
  useChangeZoneRecord,
  useZoneRecords,
  ZONE_RECORD_TYPES,
  type Owner,
  type ZoneRecord,
  type ZoneRecordType,
} from "@/lib/addresses";

import { refusalText } from "./refusalText";

const DEFAULT_TTL = 3600;

function shownName(name: string, zone: string): string {
  return name === "" ? zone : `${name}.${zone}`;
}

function RecordRow({
  owner,
  domainId,
  zone,
  record,
}: {
  owner: Owner;
  domainId: string;
  zone: string;
  record: ZoneRecord;
}) {
  const change = useChangeZoneRecord(owner, domainId);
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState(record.values.join("\n"));
  const [ttl, setTtl] = useState(String(record.ttl));
  return (
    <li
      className="py-1.5 text-sm"
      data-testid={`zone-record-${record.type}-${record.name}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <code dir="ltr" translate="no" className="min-w-0 flex-1 break-all">
          {shownName(record.name, zone)} {record.type}
        </code>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setEditing((e) => !e)}
        >
          {t("settingsAddrRecordEdit")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={change.isPending}
          onClick={() => change.mutate({ op: "delete", id: record.id })}
        >
          {t("settingsAddrRemove")}
        </Button>
      </div>
      {editing ? (
        <form
          className="mt-1 flex flex-col gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            change.mutate(
              {
                op: "edit",
                id: record.id,
                ttl: Number(ttl),
                values: recordValues(values),
              },
              { onSuccess: () => setEditing(false) },
            );
          }}
        >
          <textarea
            dir="ltr"
            aria-label={t("settingsAddrRecordValues")}
            className="min-h-16 rounded-md border bg-transparent p-2 font-mono text-xs"
            value={values}
            onChange={(e) => setValues(e.target.value)}
          />
          <Input
            dir="ltr"
            aria-label={t("settingsAddrRecordTtl")}
            inputMode="numeric"
            value={ttl}
            onChange={(e) => setTtl(e.target.value)}
          />
          <Button type="submit" size="sm" disabled={change.isPending}>
            {t("settingsAddrRecordSave")}
          </Button>
        </form>
      ) : (
        <ul
          dir="ltr"
          className="font-mono text-xs text-[var(--color-muted-foreground)]"
        >
          {record.values.map((v) => (
            <li key={v} className="break-all">
              {v}
            </li>
          ))}
        </ul>
      )}
      {change.error && (
        <p
          role="alert"
          className="mt-1 text-xs text-[var(--color-destructive)]"
        >
          {refusalText(change.error)}
        </p>
      )}
    </li>
  );
}

/** A handed-over zone's DNS records: the platform's (read-only) and the
 * owner's (add, edit, delete), written into the zone by the edge. */
export function ZoneRecordsSection({
  owner,
  domainId,
  zone,
}: {
  owner: Owner;
  domainId: string;
  zone: string;
}) {
  const records = useZoneRecords(owner, domainId);
  const change = useChangeZoneRecord(owner, domainId);
  const [name, setName] = useState("");
  const [type, setType] = useState<ZoneRecordType>("MX");
  const [values, setValues] = useState("");
  const typeId = useId();
  return (
    <details className="mt-2 rounded-md border p-2">
      <summary className="cursor-pointer text-sm font-medium">
        {t("settingsAddrRecordsTitle")}
      </summary>
      <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
        {t("settingsAddrRecordsHint")}
      </p>
      {records.data && (
        <>
          <ul className="mt-2 divide-y">
            {records.data.system.map((s) => (
              <li key={`${s.type} ${s.name}`} className="py-1.5 text-sm">
                <code dir="ltr" translate="no" className="break-all">
                  {shownName(s.name, zone)} {s.type} {s.value}
                </code>{" "}
                <span className="text-xs text-[var(--color-muted-foreground)]">
                  {t("settingsAddrRecordSystem")}
                </span>
              </li>
            ))}
            {records.data.records.map((r) => (
              <RecordRow
                key={r.id}
                owner={owner}
                domainId={domainId}
                zone={zone}
                record={r}
              />
            ))}
          </ul>
        </>
      )}
      <form
        className="mt-2 flex flex-col gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          change.mutate(
            {
              op: "add",
              record: {
                name: name.trim(),
                type,
                ttl: DEFAULT_TTL,
                values: recordValues(values),
              },
            },
            {
              onSuccess: () => {
                setName("");
                setValues("");
              },
            },
          );
        }}
      >
        <div className="flex flex-wrap gap-2">
          <Input
            dir="ltr"
            aria-label={t("settingsAddrZoneRecordName")}
            placeholder="@"
            className="min-w-0 flex-1"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <label htmlFor={typeId} className="sr-only">
            {t("settingsAddrZoneRecordType")}
          </label>
          <select
            id={typeId}
            className="rounded-md border bg-transparent px-2 text-sm"
            value={type}
            onChange={(e) => setType(e.target.value as ZoneRecordType)}
          >
            {ZONE_RECORD_TYPES.map((ty) => (
              <option key={ty} value={ty}>
                {ty}
              </option>
            ))}
          </select>
        </div>
        <textarea
          dir="ltr"
          aria-label={t("settingsAddrRecordValues")}
          placeholder={t("settingsAddrRecordValuesHint")}
          className="min-h-16 rounded-md border bg-transparent p-2 font-mono text-xs"
          value={values}
          onChange={(e) => setValues(e.target.value)}
        />
        <Button type="submit" size="sm" disabled={change.isPending}>
          {t("settingsAddrRecordAdd")}
        </Button>
        {change.error && (
          <p role="alert" className="text-xs text-[var(--color-destructive)]">
            {refusalText(change.error)}
          </p>
        )}
      </form>
    </details>
  );
}
