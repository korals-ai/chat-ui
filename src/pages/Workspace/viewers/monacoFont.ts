// Monaco's default stack falls back to Courier New, whose Arabic glyphs are
// fixed-width and never join; Arabic script must reach a font that shapes.
export function editorFontFamily(brandFamily?: string): string {
  const brand = brandFamily ? `"${brandFamily}", ` : "";
  return `Consolas, Menlo, Monaco, "Droid Sans Mono", ${brand}Tahoma, "Segoe UI", "Geeza Pro", "Noto Sans Arabic", monospace`;
}
