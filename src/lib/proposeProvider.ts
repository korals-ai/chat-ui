export const PROPOSE_PROVIDER_TOOL = "mcp__builder__propose_provider";

/** One proposed agent role: `content` is the whole role file
 * (YAML frontmatter, then its instructions), saved at
 * `.claude/agents/<name>.md`. */
export interface ProposedRole {
  name: string;
  content: string;
}

export interface ProviderProposal {
  slug: string;
  displayName: string;
  instructions: string | null;
  roles: ProposedRole[];
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

export function providerProposalFromArgs(
  args: unknown,
): ProviderProposal | null {
  if (typeof args !== "object" || args === null) return null;
  const raw = args as Record<string, unknown>;
  const slug = nonEmptyString(raw.slug);
  const displayName = nonEmptyString(raw.display_name);
  if (slug === null || displayName === null) return null;
  if (raw.instructions !== undefined && typeof raw.instructions !== "string")
    return null;
  const roles = rolesFromArgs(raw.roles);
  if (roles === null) return null;
  return {
    slug,
    displayName,
    instructions: nonEmptyString(raw.instructions),
    roles,
  };
}

function rolesFromArgs(raw: unknown): ProposedRole[] | null {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) return null;
  const roles: ProposedRole[] = [];
  for (const item of raw as unknown[]) {
    if (typeof item !== "object" || item === null) return null;
    const { name, content } = item as Record<string, unknown>;
    const validName = nonEmptyString(name);
    if (validName === null || typeof content !== "string") return null;
    roles.push({ name: validName, content });
  }
  return roles;
}

type LoosePart = { type?: unknown; toolName?: unknown; isError?: unknown };

export function isProposeProviderCardPart(raw: unknown): boolean {
  if (typeof raw !== "object" || raw === null) return false;
  const part = raw as LoosePart;
  return (
    part.type === "tool-call" &&
    part.toolName === PROPOSE_PROVIDER_TOOL &&
    part.isError !== true
  );
}
