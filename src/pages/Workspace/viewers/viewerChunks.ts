// The viewers loaded as their own chunks. LazyViewer renders them and
// prefetchViewers warms them; both import through these, so one chunk
// serves both.
export const loadPdfViewer = () => import("./PdfViewer");
export const loadCsvGrid = () => import("./spreadsheet/CsvGrid");
export const loadDxfViewer = () => import("./DxfViewer");
export const loadCadPreviewViewer = () => import("./CadPreviewViewer");

// The in-browser DXF viewer is only the fallback when the server makes no
// preview, so its 240 kB are not warmed; the drawing preview is.
export const VIEWER_CHUNKS = [loadPdfViewer, loadCsvGrid, loadCadPreviewViewer];
