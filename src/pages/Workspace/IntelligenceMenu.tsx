import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { t } from "@/i18n";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown } from "lucide-react";

import { api } from "@/lib/api";
import {
  LARGE_CONTEXT_LABEL,
  hasLargeContext,
} from "@/lib/contextWindowMarker";
import { cn } from "@/lib/utils";
import type { ModelOption } from "@/types";

import { SmallModelHint } from "./SmallModelHint";

const LARGE_CONTEXT_SEPARATOR = " · ";

export type Intelligence = "standard" | "extended";

interface Props {
  intelligence: Intelligence;
  onIntelligenceChange: (next: Intelligence) => void;
  model: string;
  onModelChange: (next: string) => void;
  memoryEnabled: boolean;
  onMemoryChange: (next: boolean) => void;
  disabled?: boolean;
}

export function IntelligenceMenu({
  intelligence,
  onIntelligenceChange,
  model,
  onModelChange,
  memoryEnabled,
  onMemoryChange,
  disabled = false,
}: Props) {
  const { data: models = [] } = useQuery({
    queryKey: ["chat-models"],
    queryFn: api.listModels,
    staleTime: 5 * 60 * 1000,
  });

  const intelligenceLabel =
    intelligence === "extended" ? t("extended") : t("standard");

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild disabled={disabled}>
        <button
          type="button"
          aria-label={t("intelligenceAndModel")}
          className={cn(
            "flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px]",
            "text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]",
          )}
        >
          <span className="truncate">{intelligenceLabel}</span>
          <ChevronDown className="h-3 w-3" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className={cn(
            "z-50 min-w-[220px] rounded-md border border-[var(--color-border)]",
            "bg-[var(--color-surface)] p-1 text-[13px] shadow-lg",
          )}
        >
          <DropdownMenu.Label className="px-2 pb-1 pt-1.5 text-caption font-medium text-[var(--color-text-dim)]">
            {t("intelligence")}
          </DropdownMenu.Label>
          <IntelligenceItem
            label={t("standard")}
            sublabel={t("standardHelp")}
            selected={intelligence === "standard"}
            onSelect={() => onIntelligenceChange("standard")}
          />
          <IntelligenceItem
            label={t("extended")}
            sublabel={t("extendedHelp")}
            selected={intelligence === "extended"}
            onSelect={() => onIntelligenceChange("extended")}
          />

          <DropdownMenu.Separator className="my-1 h-px bg-[var(--color-border)]" />

          <DropdownMenu.Label className="px-2 pb-1 pt-0.5 text-caption font-medium text-[var(--color-text-dim)]">
            {t("memory")}
          </DropdownMenu.Label>
          <IntelligenceItem
            label={t("on")}
            sublabel={t("memoryOnHelp")}
            selected={memoryEnabled}
            onSelect={() => onMemoryChange(true)}
          />
          <IntelligenceItem
            label={t("off")}
            sublabel={t("memoryOffHelp")}
            selected={!memoryEnabled}
            onSelect={() => onMemoryChange(false)}
          />

          <DropdownMenu.Separator className="my-1 h-px bg-[var(--color-border)]" />

          <DropdownMenu.Label className="px-2 pb-1 pt-0.5 text-caption font-medium text-[var(--color-text-dim)]">
            {t("model")}
          </DropdownMenu.Label>
          {models.length === 0 ? (
            <div className="px-2 py-1.5 text-[12px] text-[var(--color-text-dim)]">
              {t("loading")}
            </div>
          ) : (
            models.map((m) => (
              <ModelItem
                key={m.id}
                option={m}
                selected={m.id === model}
                onSelect={() => onModelChange(m.id)}
              />
            ))
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function IntelligenceItem({
  label,
  sublabel,
  selected,
  onSelect,
}: {
  label: string;
  sublabel: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <DropdownMenu.Item
      className={cn(
        "flex cursor-pointer items-start gap-2 rounded px-2 py-1.5",
        "outline-none focus:bg-[var(--color-surface-2)]",
      )}
      onSelect={onSelect}
    >
      <Check
        className={cn(
          "mt-0.5 h-3.5 w-3.5 shrink-0",
          selected ? "opacity-100" : "opacity-0",
        )}
      />
      <span className="flex flex-col">
        <span className="font-medium text-[var(--color-text)]">{label}</span>
        <span className="text-caption text-[var(--color-text-dim)]">
          {sublabel}
        </span>
      </span>
    </DropdownMenu.Item>
  );
}

function ModelItem({
  option,
  selected,
  onSelect,
}: {
  option: ModelOption;
  selected: boolean;
  onSelect: () => void;
}) {
  const marker = hasLargeContext(option.max_context_tokens) && (
    <span className="text-caption text-[var(--color-text-dim)]">
      {LARGE_CONTEXT_SEPARATOR}
      {LARGE_CONTEXT_LABEL}
    </span>
  );
  return (
    <DropdownMenu.Item
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5",
        "outline-none focus:bg-[var(--color-surface-2)]",
      )}
      onSelect={onSelect}
    >
      <Check
        className={cn(
          "h-3.5 w-3.5 shrink-0",
          selected ? "opacity-100" : "opacity-0",
        )}
      />
      <span className="truncate text-[var(--color-text)]">
        {option.label}
        {marker}
      </span>
      <SmallModelHint label={option.small_model_label} />
    </DropdownMenu.Item>
  );
}
