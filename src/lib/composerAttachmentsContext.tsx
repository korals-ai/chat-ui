/* eslint-disable react-refresh/only-export-components -- context module: the
   two useContext hooks belong with the provider + the module-local contexts
   they read. Splitting them into a sibling adds import churn and a third
   near-identically-named file (composerAttachments*.ts) for a dev-only Fast
   Refresh boundary — not worth it. */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

import type { Attachment, AttachmentsApi } from "./composerAttachments";

type InsertFn = (item: Attachment) => void;

const Ctx = createContext<AttachmentsApi | null>(null);
const RegisterCtx = createContext<((fn: InsertFn | null) => void) | null>(null);

export function ComposerAttachmentsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const insertRef = useRef<InsertFn | null>(null);

  const register = useCallback((fn: InsertFn | null) => {
    insertRef.current = fn;
  }, []);

  const api = useMemo<AttachmentsApi>(
    () => ({
      add: (...items: Attachment[]) => {
        for (const item of items) insertRef.current?.(item);
      },
    }),
    [],
  );

  return (
    <RegisterCtx.Provider value={register}>
      <Ctx.Provider value={api}>{children}</Ctx.Provider>
    </RegisterCtx.Provider>
  );
}

export function useComposerAttachmentsContext(): AttachmentsApi | null {
  return useContext(Ctx);
}

export function useRegisterComposerInsert():
  | ((fn: InsertFn | null) => void)
  | null {
  return useContext(RegisterCtx);
}
