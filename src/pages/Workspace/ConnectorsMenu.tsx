import { useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, Circle, Plug } from "lucide-react";
import { SiOdoo, SiTelegram } from "react-icons/si";
import { FaSlack } from "react-icons/fa6";
import type { IconType } from "react-icons";

import { useCurrentChatActor } from "@/hooks/useChatActor";
import { useShake } from "@/hooks/useShake";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";
import {
  useConnectorCatalog,
  useMyConnectors,
  type ConnectorFormSpec,
} from "@/lib/connectors";
import { connectorNav, writeNav } from "@/pages/Workspace/navParams";

const MAX_VISIBLE_ICONS = 3;

const CONNECTOR_BRANDS: Record<string, { Icon: IconType; color: string }> = {
  odoo: { Icon: SiOdoo, color: "#714B67" },
  telegram: { Icon: SiTelegram, color: "#26A5E4" },
  slack: { Icon: FaSlack, color: "#4A154B" },
};

function ConnectorIcon({
  name,
  className,
  dimmed,
}: {
  name: string;
  className?: string;
  dimmed?: boolean;
}) {
  const brand = CONNECTOR_BRANDS[name];
  if (!brand) {
    return (
      <Plug
        className={cn(className, "text-[var(--color-text-dim)]")}
        style={dimmed ? { opacity: 0.45 } : undefined}
      />
    );
  }
  return (
    <brand.Icon
      className={className}
      style={{ color: brand.color, opacity: dimmed ? 0.45 : 1 }}
    />
  );
}

const OVERFLOW_MARK = "…";

function sortConnectedFirst(
  specs: ConnectorFormSpec[],
  state: Record<string, { enabled?: boolean } | undefined>,
): ConnectorFormSpec[] {
  return [...specs].sort((a, b) => {
    const aConnected = state[a.name]?.enabled ? 0 : 1;
    const bConnected = state[b.name]?.enabled ? 0 : 1;
    return aConnected - bConnected;
  });
}

export function ConnectorsMenu({ disabled = false }: { disabled?: boolean }) {
  const catalog = useConnectorCatalog();
  const mine = useMyConnectors();
  const [searchParams, setSearchParams] = useSearchParams();
  const openConnections = (spec: ConnectorFormSpec) =>
    setSearchParams(writeNav(searchParams, connectorNav(spec.name)));

  if (catalog.isError || (catalog.data && catalog.data.length === 0)) {
    return null;
  }

  const state = mine.data ?? {};
  const specs = sortConnectedFirst(catalog.data ?? [], state);
  const visible = specs.slice(0, MAX_VISIBLE_ICONS);
  const overflow = specs.length - visible.length;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={t("chatConnectorsLabel")}
          disabled={catalog.isLoading || disabled}
          className={cn(
            "flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-[12px]",
            "text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]",
            "disabled:opacity-40",
          )}
        >
          {visible.length === 0 ? (
            <Plug className="h-3.5 w-3.5 text-[var(--color-text-dim)]" />
          ) : (
            visible.map((spec) => (
              <ConnectorIcon
                key={spec.name}
                name={spec.name}
                className="h-3.5 w-3.5"
                dimmed={!state[spec.name]?.enabled}
              />
            ))
          )}
          {overflow > 0 && (
            <span aria-hidden="true" className="text-[var(--color-text-dim)]">
              {OVERFLOW_MARK}
            </span>
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          className={cn(
            "z-50 min-w-[220px] rounded-md border border-[var(--color-border)]",
            "bg-[var(--color-surface)] p-1 text-[13px] shadow-lg",
          )}
        >
          {specs.map((spec) => (
            <ConnectorRow
              key={spec.name}
              spec={spec}
              connected={state[spec.name]?.enabled ?? false}
              onOpenConnections={openConnections}
            />
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function ConnectorRow({
  spec,
  connected,
  onOpenConnections,
}: {
  spec: ConnectorFormSpec;
  connected: boolean;
  onOpenConnections: (spec: ConnectorFormSpec) => void;
}) {
  const icon = <ConnectorIcon name={spec.name} className="h-4 w-4 shrink-0" />;
  const statusIndicator = connected ? (
    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-green-600 dark:text-green-400" />
  ) : (
    <Circle className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-dim)]" />
  );

  const [shakeSignal, setShakeSignal] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const shakeRef = useShake<HTMLButtonElement>(shakeSignal);

  if (connected) {
    return (
      <div>
        <button
          ref={shakeRef}
          type="button"
          onClick={() => {
            setShakeSignal((n) => n + 1);
            setHintOpen((v) => !v);
          }}
          className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start outline-none focus:bg-[var(--color-surface-2)]"
        >
          {icon}
          <span className="truncate text-[var(--color-text)]">
            {spec.title}
          </span>
          <span className="ms-auto">{statusIndicator}</span>
        </button>
        {hintOpen && (
          <p className="px-2 pb-1.5 text-caption text-[var(--color-text-dim)]">
            {t("chatConnectorConnectedHint", {
              title: spec.title,
              hint: spec.usage_hint || t("chatConnectorUseIt"),
            })}
          </p>
        )}
      </div>
    );
  }

  return (
    <DropdownMenu.Item
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5",
        "outline-none focus:bg-[var(--color-surface-2)]",
      )}
      onSelect={() => onOpenConnections(spec)}
    >
      {icon}
      <span className="truncate text-[var(--color-text)]">{spec.title}</span>
      <span className="ms-auto">{statusIndicator}</span>
    </DropdownMenu.Item>
  );
}

export function ComposerConnectorsButton() {
  const actor = useCurrentChatActor();
  return <ConnectorsMenu disabled={!actor.canAct} />;
}
