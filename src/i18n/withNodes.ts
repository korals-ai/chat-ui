import { Fragment, createElement, type ReactNode } from "react";

// A translated sentence that wraps elements: t() leaves `{name}` placeholders
// it has no string for, and this swaps each one for its node, so the
// translation keeps the whole sentence and its own word order.
export function withNodes(
  text: string,
  nodes: Record<string, ReactNode>,
): ReactNode {
  const parts = text.split(/\{(\w+)\}/g);
  return createElement(
    Fragment,
    null,
    ...parts.map((part, i) =>
      i % 2 === 1 ? (part in nodes ? nodes[part] : `{${part}}`) : part,
    ),
  );
}
