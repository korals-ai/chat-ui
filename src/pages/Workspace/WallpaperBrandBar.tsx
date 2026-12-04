import type { ReactNode } from "react";

import { BrandMark } from "@/components/BrandMark";
import { product } from "@/lib/runtimeConfig";

// The provider's mark and name across the top of the full desktop, like a
// computer's menu bar.
export function WallpaperBrandBar({ children }: { children?: ReactNode }) {
  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-2 bg-black/20 px-4">
      <span className="flex min-w-0 items-center gap-2">
        <BrandMark size={24} onDark />
        <span dir="auto" className="truncate text-sm font-medium">
          {product().name}
        </span>
      </span>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}
