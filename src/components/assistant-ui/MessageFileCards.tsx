import { useAuiState } from "@assistant-ui/react";
import { useMemo, type FC } from "react";

import { FileCards } from "@/components/assistant-ui/FileCards";
import { replyFileCards } from "@/lib/fileOps";

// The files a finished reply created or changed in the team files, one card
// each; images are in the reply's gallery instead.
export const MessageFileCards: FC = () => {
  const content = useAuiState((s) => s.message?.content ?? []);
  const files = useMemo(() => replyFileCards(content), [content]);
  return <FileCards files={files} />;
};
