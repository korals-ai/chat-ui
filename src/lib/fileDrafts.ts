import { workspaceKey } from "@/auth/accountScope";

interface FileDraft {
  text: string;
  savedAt: number;
}

function draftKey(path: string): string {
  return workspaceKey(`file-draft:${path}`);
}

export function saveDraft(path: string, text: string): void {
  const key = draftKey(path);
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ text, savedAt: Date.now() } satisfies FileDraft),
    );
  } catch {
    // Quota exceeded / storage disabled — nothing else we can do.
  }
}

export function loadDraft(path: string): FileDraft | null {
  const key = draftKey(path);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FileDraft>;
    if (typeof parsed.text !== "string") return null;
    return { text: parsed.text, savedAt: parsed.savedAt ?? 0 };
  } catch {
    return null;
  }
}

export function clearDraft(path: string): void {
  const key = draftKey(path);
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage disabled — nothing to clear.
  }
}
