const MB = 1024 * 1024;

export const IMAGE_MAX_PREVIEW_BYTES = 20 * MB;

export const PDF_MAX_PREVIEW_BYTES = 50 * MB;

export const HTML_MAX_PREVIEW_BYTES = 10 * MB;

export const SHEET_MAX_PREVIEW_BYTES = 25 * MB;

export const DXF_MAX_PREVIEW_BYTES = 15 * MB;

export const TEXT_MAX_PREVIEW_BYTES = 10 * MB;

export const MARKDOWN_RENDER_MAX_BYTES = 2 * MB;

export function formatBytes(n: number): string {
  if (n >= MB) return `${(n / MB).toFixed(n >= 10 * MB ? 0 : 1)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
}
