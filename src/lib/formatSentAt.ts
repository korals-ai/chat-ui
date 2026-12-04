import { intlLocale } from "@/i18n";

export function formatSentAt(sentAt: string): string | null {
  const date = new Date(sentAt);
  if (Number.isNaN(date.getTime())) return null;
  const time = date.toLocaleTimeString(intlLocale(), {
    hour: "numeric",
    minute: "2-digit",
  });
  const today = new Date();
  const sameDay =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();
  if (sameDay) return time;
  return `${date.toLocaleDateString(intlLocale(), {
    month: "short",
    day: "numeric",
  })}, ${time}`;
}
