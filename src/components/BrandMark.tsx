import { product, runtimeConfig } from "@/lib/runtimeConfig";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

// The install theme's mark (lib/brandTheme.ts), in the variant for the
// surface it sits on: `onDark` forces the dark-surface variant (the banner).
// Without a theme mark: the provider's own logo (public-config brand).
export function BrandMark({
  size,
  onDark = false,
  className,
}: {
  size: number;
  onDark?: boolean;
  className?: string;
}) {
  const theme = useTheme((s) => s.theme);
  const mark = runtimeConfig()?.theme?.markUrl;
  const src = mark
    ? onDark || theme === "dark"
      ? mark.dark
      : mark.light
    : product().logoUrl;
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      aria-hidden
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={cn(
        "shrink-0 self-start object-contain select-none",
        className,
      )}
      draggable={false}
    />
  );
}
