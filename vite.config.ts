import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { compression } from "vite-plugin-compression2";
import { appShell } from "./vite-plugins/app-shell";
import { assetFileName } from "./vite-plugins/asset-file-names";
import { buildVersion } from "./vite-plugins/build-version";
import { devConfigJson } from "./vite-plugins/dev-config-json";
import { reactDevtoolsMcp } from "./vite-plugins/react-devtools-mcp";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    devConfigJson(process.env),
    buildVersion(process.env),
    reactDevtoolsMcp(),
    // Only hashed assets: the entrypoint scripts rewrite index.html and
    // write config.json at container start, so a precompressed copy of
    // either would be stale.
    compression({
      include: /assets\/[^/]+\.(js|css|svg)$/,
      algorithms: ["gzip", "brotliCompress"],
    }),
    appShell(path.resolve(__dirname, "dist")),
  ],
  // The app may be served under a path the container learns only at start
  // (docker-entrypoint.d/42-base-path.sh), and the hashed assets are never
  // rewritten: a script or style names another file relative to itself. The
  // pages name files from the root, which that script prefixes.
  experimental: {
    renderBuiltUrl: (filename, { hostType }) =>
      hostType === "html" ? `/${filename}` : { relative: true },
  },
  build: {
    target: ["chrome89", "edge89", "firefox89", "safari15"],
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
        developers: path.resolve(__dirname, "developers.html"),
      },
      output: { assetFileNames: assetFileName },
    },
  },
  optimizeDeps: {
    esbuildOptions: {
      target: ["chrome89", "edge89", "firefox89", "safari15"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@cobrowse": path.resolve(__dirname, "./src/cobrowse/protocol"),
    },
  },
  server: {
    port: 5173,
    fs: {
      allow: [
        path.resolve(__dirname),
        path.resolve(__dirname, "./src/cobrowse/protocol"),
      ],
    },
    proxy: {
      "/api": {
        target: process.env.VITE_API_URL || "https://acme.example.com",
        changeOrigin: true,
        secure: false,
        ws: true,
      },
      "/transcribe": {
        target: process.env.VITE_API_URL || "https://acme.example.com",
        changeOrigin: true,
        secure: false,
        ws: true,
      },
    },
  },
});
