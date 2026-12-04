// Scripts are emitted as .js, the one script extension every static server
// types as JavaScript. A browser keeps an asset cached under its URL with the
// type it was first served with: chat-ui 0.56.0–0.61.0 served the pdf.js
// worker's .mjs as application/octet-stream and every PDF failed until the
// worker moved to a new URL.
const SCRIPT = /\.[cm]?js$/;

export function assetFileName(asset: { names: readonly string[] }): string {
  return asset.names.some((name) => SCRIPT.test(name))
    ? "assets/[name]-[hash].js"
    : "assets/[name]-[hash][extname]";
}
