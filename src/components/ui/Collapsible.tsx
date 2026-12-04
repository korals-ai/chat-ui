// Copied from shadcn-ui/ui apps/www/registry/new-york/ui/collapsible.tsx at shadcn@2.1.0
// Collapsible, CollapsibleTrigger, CollapsibleContent
// Changed: Trigger and Content read the primitive's short names; no "use client".
import * as CollapsiblePrimitive from "@radix-ui/react-collapsible";

const Collapsible = CollapsiblePrimitive.Root;
const CollapsibleTrigger = CollapsiblePrimitive.Trigger;
const CollapsibleContent = CollapsiblePrimitive.Content;

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
