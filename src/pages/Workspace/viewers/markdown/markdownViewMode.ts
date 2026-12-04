import { MARKDOWN_RENDER_MAX_BYTES } from "../previewLimits";

export type MarkdownViewMode = "preview" | "source";

const STORAGE_KEY = "md-viewer-mode";

export function loadMarkdownViewMode(): MarkdownViewMode {
  try {
    return localStorage.getItem(STORAGE_KEY) === "source"
      ? "source"
      : "preview";
  } catch {
    return "preview";
  }
}

export function saveMarkdownViewMode(mode: MarkdownViewMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    /* see loadMarkdownViewMode */
  }
}

export function isTooBigToRender(sizeBytes: number): boolean {
  return sizeBytes > MARKDOWN_RENDER_MAX_BYTES;
}

export function effectiveMarkdownViewMode(
  picked: MarkdownViewMode,
  sizeBytes: number,
): MarkdownViewMode {
  return isTooBigToRender(sizeBytes) ? "source" : picked;
}
