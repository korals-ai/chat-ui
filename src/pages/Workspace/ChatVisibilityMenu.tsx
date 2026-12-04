import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { t, uiDir, type MessageKey } from "@/i18n";
import { Check, ChevronDown, Lock, Users } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Visibility } from "@/types";

// vercel/chatbot's visibility selector: each choice names who sees the chat
// and says it in one line; the active one carries the check.
const CHOICES: readonly {
  value: Visibility;
  label: MessageKey;
  description: MessageKey;
}[] = [
  {
    value: "team",
    label: "visibleToTeam",
    description: "visibilityTeamDescription",
  },
  {
    value: "private",
    label: "privateToMe",
    description: "visibilityPrivateDescription",
  },
];

interface Props {
  visibility: Visibility;
  onVisibilityChange: (next: Visibility) => void;
}

export function ChatVisibilityMenu({ visibility, onVisibilityChange }: Props) {
  const Icon = visibility === "private" ? Lock : Users;

  return (
    <DropdownMenu.Root dir={uiDir()}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={t("whoCanSee")}
          className={cn(
            "flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px]",
            "hover:bg-[var(--color-surface-2)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]",
            visibility === "private"
              ? "text-amber-500"
              : "text-[var(--color-text-muted)]",
          )}
        >
          <Icon className="h-3 w-3" />
          <span className="truncate">
            {visibility === "private" ? t("private") : t("team")}
          </span>
          <ChevronDown className="h-3 w-3" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className={cn(
            "z-50 w-[260px] max-w-[calc(100vw-16px)] rounded-md border border-[var(--color-border)]",
            "bg-[var(--color-surface)] p-1 text-[13px] shadow-lg",
          )}
        >
          <DropdownMenu.Label className="px-2 pb-1 pt-1.5 text-caption font-medium text-[var(--color-text-dim)]">
            {t("whoCanSee")}
          </DropdownMenu.Label>
          {CHOICES.map((choice) => {
            const ChoiceIcon = choice.value === "private" ? Lock : Users;
            const active = visibility === choice.value;
            return (
              <DropdownMenu.Item
                key={choice.value}
                data-active={active}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded px-2 py-1.5",
                  "outline-none focus:bg-[var(--color-surface-2)]",
                )}
                onSelect={() => onVisibilityChange(choice.value)}
              >
                <ChoiceIcon
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-text-dim)]"
                  aria-hidden
                />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-medium text-[var(--color-text)]">
                    {t(choice.label)}
                  </span>
                  <span className="text-caption text-[var(--color-text-dim)]">
                    {t(choice.description)}
                  </span>
                </span>
                <Check
                  className={cn(
                    "mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]",
                    active ? "opacity-100" : "opacity-0",
                  )}
                  aria-hidden
                />
              </DropdownMenu.Item>
            );
          })}
          <p className="px-2 pb-1 pt-1.5 text-caption text-[var(--color-text-dim)]">
            {t("visibilityHint")}
          </p>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
