import type {
  ProviderFileContent,
  ProviderFileMeta,
  ProviderFileVersion,
} from "./providerApi";

/** A layer's file calls (a provider's, or the platform's on the staff
 * site), and the query-key scope its caches live under. */
export interface InstructionFilesClient {
  scope: readonly string[];
  listFiles(): Promise<ProviderFileMeta[]>;
  fileContent(path: string): Promise<ProviderFileContent>;
  putFile(path: string, content: string): Promise<void>;
  deleteFile(path: string): Promise<void>;
  fileHistory(path: string): Promise<ProviderFileVersion[]>;
  restoreFile(path: string, seq: number): Promise<void>;
}

export const historyKey = (scope: readonly string[], path: string) =>
  [...scope, "history", path] as const;
