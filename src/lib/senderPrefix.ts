const SENDER_PREFIX_RE =
  /^\[[^\]\n·]{1,64} · \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] /;

export function stripLeadingSenderPrefix(text: string): string {
  return text.replace(SENDER_PREFIX_RE, "");
}
