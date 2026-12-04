import { CheckCircle2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { intlLocale, t } from "@/i18n";
import { browserTimezone } from "@/lib/proposeSchedule";
import { describeRuleWithZone, formatExactTime } from "@/lib/scheduleFormat";
import {
  ruleFromForm,
  type ChatScheduleForm,
  type Repeat,
} from "@/lib/scheduleFromChat";
import { useCreateSchedule, type Schedule } from "@/lib/schedules";
import type { Visibility } from "@/types";

import { writeNav } from "./navParams";

const REPEATS: readonly Repeat[] = ["daily", "weekdays", "weekly", "once"];
const REPEAT_LABEL = {
  daily: "chatScheduleRepeatDaily",
  weekdays: "chatScheduleRepeatWeekdays",
  weekly: "chatScheduleRepeatWeekly",
  once: "chatScheduleRepeatOnce",
} as const;

// A Sunday, so day i of the week is this date plus i.
const A_SUNDAY = Date.UTC(2026, 10, 15, 12);

function weekdayNames(): string[] {
  const format = new Intl.DateTimeFormat(intlLocale(), {
    weekday: "long",
    timeZone: "UTC",
  });
  return Array.from({ length: 7 }, (_, i) =>
    format.format(new Date(A_SUNDAY + i * 86_400_000)),
  );
}

function tomorrow(): string {
  const d = new Date(Date.now() + 86_400_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// The Schedule this chat form, loaded when the dialog first opens.
export default function ScheduleChatForm({
  name: initialName,
  prompt: initialPrompt,
  visibility: initialVisibility,
  onClose,
}: {
  name: string;
  prompt: string;
  visibility: Visibility;
  onClose: () => void;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const create = useCreateSchedule();
  // One id per opened dialog: a retried submit never makes a second schedule.
  const [requestId] = useState(() => crypto.randomUUID());
  const [name, setName] = useState(initialName);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [visibility, setVisibility] = useState<Visibility>(initialVisibility);
  const [form, setForm] = useState<ChatScheduleForm>({
    repeat: "daily",
    time: "09:00",
    weekday: 1,
    date: tomorrow(),
  });
  const timezone = useMemo(() => browserTimezone(), []);
  const days = useMemo(() => weekdayNames(), []);
  const rule = ruleFromForm(form);
  const ready = rule !== null && name.trim() !== "" && prompt.trim() !== "";

  const submit = () => {
    if (!ready) return;
    create.mutate({
      client_request_id: requestId,
      name: name.trim(),
      prompt: prompt.trim(),
      timezone,
      visibility,
      ...rule,
    });
  };

  if (create.data) {
    return (
      <Scheduled
        schedule={create.data}
        onClose={onClose}
        onView={(id) => {
          onClose();
          setSearchParams(
            writeNav(searchParams, {
              view: "scheduled",
              scheduleId: id,
              chatId: null,
            }),
          );
        }}
      />
    );
  }

  const field = "flex flex-col gap-1 text-caption text-[var(--color-text-dim)]";
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <DialogHeader>
        <DialogTitle>{t("chatScheduleThisChat")}</DialogTitle>
        <DialogDescription>{t("chatScheduleRunSendsAsYou")}</DialogDescription>
      </DialogHeader>
      <label className={field}>
        {t("chatScheduleName")}
        <Input
          dir="auto"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label className={field}>
        {t("chatSchedulePrompt")}
        <Textarea
          dir="auto"
          rows={4}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={field}>
          {t("chatScheduleRepeat")}
          <Select
            value={form.repeat}
            onChange={(e) =>
              setForm({ ...form, repeat: e.target.value as Repeat })
            }
          >
            {REPEATS.map((repeat) => (
              <option key={repeat} value={repeat}>
                {t(REPEAT_LABEL[repeat])}
              </option>
            ))}
          </Select>
        </label>
        {form.repeat === "weekly" && (
          <label className={field}>
            {t("chatScheduleDay")}
            <Select
              value={String(form.weekday)}
              onChange={(e) =>
                setForm({ ...form, weekday: Number(e.target.value) })
              }
            >
              {days.map((day, i) => (
                <option key={day} value={i}>
                  {day}
                </option>
              ))}
            </Select>
          </label>
        )}
        {form.repeat === "once" && (
          <label className={field}>
            {t("chatScheduleDate")}
            <Input
              type="date"
              dir="ltr"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </label>
        )}
        <label className={field}>
          {t("chatScheduleTime")}
          <Input
            type="time"
            dir="ltr"
            value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })}
          />
        </label>
        <label className={field}>
          {t("chatScheduleWhoCanSee")}
          <Select
            value={visibility}
            onChange={(e) => setVisibility(e.target.value as Visibility)}
          >
            <option value="team">{t("visibleToTeam")}</option>
            <option value="private">{t("privateToMe")}</option>
          </Select>
        </label>
      </div>
      {rule !== null && (
        <p data-testid="schedule-chat-rule" className="text-sm">
          {describeRuleWithZone({
            cron: "cron" in rule ? rule.cron : null,
            at: "at" in rule ? rule.at : null,
            timezone,
          })}
        </p>
      )}
      {create.error && (
        <p role="alert" className="text-sm text-red-600">
          {create.error.detail ?? create.error.message}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          {t("chatScheduleCancel")}
        </Button>
        <Button type="submit" size="sm" disabled={!ready || create.isPending}>
          {t("chatScheduleSubmit")}
        </Button>
      </div>
    </form>
  );
}

function Scheduled({
  schedule,
  onClose,
  onView,
}: {
  schedule: Schedule;
  onClose: () => void;
  onView: (scheduleId: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-1.5">
          <CheckCircle2
            className="size-4 text-[var(--color-success)]"
            aria-hidden
          />
          {t("chatScheduleScheduledCheck")}
        </DialogTitle>
        <DialogDescription className="flex flex-col gap-0.5">
          <bdi>{schedule.name}</bdi>
          <span>
            {schedule.next_run_at === null
              ? t("chatScheduleNoUpcomingRun")
              : t("chatScheduleFirstRun", {
                  time: formatExactTime(
                    schedule.next_run_at,
                    schedule.timezone,
                  ),
                })}
          </span>
        </DialogDescription>
      </DialogHeader>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          {t("chatScheduleClose")}
        </Button>
        <Button type="button" size="sm" onClick={() => onView(schedule.id)}>
          {t("chatScheduleView")}
        </Button>
      </div>
    </div>
  );
}
