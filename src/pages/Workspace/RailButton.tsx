import { type ReactNode } from "react";

import { uiDir } from "@/i18n";
import { Button } from "@/components/ui/Button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";

export function RailButton({
  tooltip,
  side = "end",
  onClick,
  children,
}: {
  tooltip: string;
  side?: "start" | "end";
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          className="h-10 w-10 [&_svg]:!h-5 [&_svg]:!w-5"
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent
        side={(side === "end") === (uiDir() === "ltr") ? "right" : "left"}
      >
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}
