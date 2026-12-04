import { lazy, Suspense, type ComponentPropsWithoutRef } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import {
  agentColorStyle,
  agentInitials,
  type AgentIdentity,
} from "@/lib/agentIdentity";
import { useAgentAvatarUrl } from "@/lib/useAgentIdentity";
import { cn } from "@/lib/utils";

const LucideByName = lazy(() => import("./agentLucideIcon"));

// An agent's face on every surface: the avatar image from the team's files,
// else its icon (an emoji or a lucide name), else its initials, on its
// colour. shadcn Avatar: the fallback shows until (and unless) the image
// loads. `label` names it for a screen reader where nothing beside it does.
// Sizes from the 16px role-card chip to the 48px icon-view tile. Initials
// stay at or above the 12px type floor, so the smallest shows one letter.
const SIZE = {
  xs: "size-4 rounded text-caption",
  sm: "size-5 rounded-md text-caption",
  md: "h-[26px] w-[25px] rounded-[5px] text-caption",
  lg: "size-9 rounded-xl text-sm",
  xl: "size-12 rounded-xl text-lead",
} as const;
export type AgentAvatarSize = keyof typeof SIZE;

export function AgentAvatar({
  agent,
  size,
  className,
  label,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof Avatar>, "children"> & {
  agent: Pick<AgentIdentity, "name" | "color" | "icon" | "avatar">;
  size: AgentAvatarSize;
  label?: string;
}) {
  const url = useAgentAvatarUrl(agent.avatar);
  const letters = agentInitials(agent.name);
  const initials = (
    <span className="leading-none font-medium">
      {size === "xs" ? Array.from(letters)[0] : letters}
    </span>
  );
  return (
    <Avatar
      {...props}
      data-slot="agent-avatar"
      data-agent-color={agent.color}
      style={agentColorStyle(agent.color)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(SIZE[size], className)}
    >
      {url && (
        <AvatarImage
          src={url}
          alt=""
          className="rounded-[inherit] object-cover"
        />
      )}
      <AvatarFallback
        dir="ltr"
        className="rounded-[inherit] bg-[color-mix(in_srgb,var(--agent)_16%,var(--color-background))] text-[var(--agent)]"
      >
        {agent.icon?.kind === "emoji" ? (
          <span className="leading-none">{agent.icon.value}</span>
        ) : agent.icon?.kind === "lucide" ? (
          <Suspense fallback={initials}>
            <LucideByName
              name={agent.icon.name}
              className="size-[60%]"
              fallback={initials}
            />
          </Suspense>
        ) : (
          initials
        )}
      </AvatarFallback>
    </Avatar>
  );
}
