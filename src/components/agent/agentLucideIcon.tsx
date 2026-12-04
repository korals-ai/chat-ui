import { createElement, type ReactNode } from "react";
import { icons } from "lucide-react";

// A lucide icon by its kebab-case name ("file-search" → FileSearch). This
// module is loaded lazily (AgentAvatar), so lucide's whole name map is one
// chunk fetched the first time an agent names an icon, never part of the
// entry script. A name lucide does not have shows `fallback`.
function pascal(kebab: string): string {
  return kebab
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

export default function LucideByName({
  name,
  className,
  fallback,
}: {
  name: string;
  className?: string;
  fallback: ReactNode;
}) {
  const key = pascal(name);
  if (!Object.hasOwn(icons, key)) return <>{fallback}</>;
  return createElement(icons[key as keyof typeof icons], {
    "aria-hidden": true,
    className,
  });
}
