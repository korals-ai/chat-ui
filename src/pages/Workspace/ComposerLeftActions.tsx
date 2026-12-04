import type { ReactNode } from "react";

// On a phone the voice button joins this start-edge group, so send stands
// alone at the end: side by side, a tap meant for send started dictation.
export function ComposerLeftActions({
  attach,
  connectors,
  voice,
}: {
  attach: ReactNode;
  connectors: ReactNode;
  voice?: ReactNode;
}) {
  return (
    <>
      {attach}
      {connectors}
      {voice}
    </>
  );
}
