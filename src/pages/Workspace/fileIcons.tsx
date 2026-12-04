import { createElement } from "react";

import { iconForExt } from "./fileIconMap";

export function FileTypeIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return createElement(iconForExt(name), { className });
}
