import { en as account } from "./account/en";
import { en as apps } from "./apps/en";
import { en as chat } from "./chat/en";
import { en as consoleArea } from "./console/en";
import { en as files } from "./files/en";
import { en as settings } from "./settings/en";
import { en as shell } from "./shell/en";
import { en as staff } from "./staff/en";
import { en as viewers } from "./viewers/en";
import { en as workspace } from "./workspace/en";

// English is the source of truth and the fallback. Each area keeps its own
// catalog; tests/i18n.test.ts checks that no key is defined twice.
export const EN_AREAS = {
  workspace,
  chat,
  shell,
  viewers,
  files,
  settings,
  console: consoleArea,
  account,
  apps,
  staff,
} as const;

export const en = {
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

export type MessageKey = keyof typeof en;
