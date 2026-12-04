import { fa as account } from "./account/fa";
import { fa as apps } from "./apps/fa";
import { fa as chat } from "./chat/fa";
import { fa as consoleArea } from "./console/fa";
import { fa as files } from "./files/fa";
import { fa as settings } from "./settings/fa";
import { fa as shell } from "./shell/fa";
import { fa as staff } from "./staff/fa";
import { fa as viewers } from "./viewers/fa";
import { fa as workspace } from "./workspace/fa";
import type { MessageKey } from "./en";

export const fa: Record<MessageKey, string> = {
  ...workspace,
  ...chat,
  ...shell,
  ...viewers,
  ...files,
  ...settings,
  ...consoleArea,
  ...account,
  ...apps,
  ...staff,
};
