export const PALETTE = {
  teal: "#0e8f83",
  amber: "#b7791f",
  rose: "#c2447a",
  violet: "#7c5cd6",
  emerald: "#1f9d5c",
  cyan: "#1b8fa8",
  coral: "#c9622a",
  plum: "#a13d8f",
} satisfies Record<string, string>;

type PaletteName = keyof typeof PALETTE;
export const PALETTE_NAMES = Object.keys(PALETTE) as PaletteName[];

const PATTERNS = ["solid", "split", "ring", "dots"] as const;
type AvatarPattern = (typeof PATTERNS)[number];

export const PRESET_KEYS: string[] = PALETTE_NAMES.flatMap((name) =>
  PATTERNS.map((pattern) => `${name}:${pattern}`),
);

function hashString(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) {
    h = (h * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function colorForId(id: string): string {
  const name = PALETTE_NAMES[hashString(id) % PALETTE_NAMES.length];
  return name ? PALETTE[name] : PALETTE.teal;
}

export function initialsForName(name: string | null | undefined): string {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  const initials = (first + last).toUpperCase();
  return initials || "?";
}

function parsePreset(
  preset: string,
): { color: string; pattern: AvatarPattern } | null {
  const [name, pattern] = preset.split(":");
  if (!name || !pattern) return null;
  if (!(name in PALETTE)) return null;
  if (!(PATTERNS as readonly string[]).includes(pattern)) return null;
  return {
    color: PALETTE[name as PaletteName],
    pattern: pattern as AvatarPattern,
  };
}

export function presetBackground(preset: string): string {
  const parsed = parsePreset(preset);
  if (!parsed) return PALETTE.teal;
  const { color, pattern } = parsed;
  switch (pattern) {
    case "solid":
      return color;
    case "split":
      return `linear-gradient(135deg, ${color} 50%, color-mix(in srgb, ${color} 55%, black) 50%)`;
    case "ring":
      return `radial-gradient(circle at 50% 50%, transparent 34%, ${color} 36%)`;
    case "dots":
      return `repeating-linear-gradient(45deg, ${color} 0 6px, color-mix(in srgb, ${color} 60%, black) 6px 12px)`;
  }
}
