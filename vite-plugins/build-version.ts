import type { Plugin } from "vite";

const BUILD_VERSION_META = "build-version";
const BUILD_VERSION_FILE = "version.json";

// The version rides in index.html and /version, never in a script: a
// value baked into the entry chunk would rename every chunk that imports it,
// and a release would stop sharing unchanged chunks with the one before.
export function buildVersion(env: NodeJS.ProcessEnv): Plugin {
  let version = "";
  return {
    name: "build-version",
    apply: "build",
    configResolved() {
      version = env.BUILD_VERSION ?? "";
      if (!version)
        throw new Error(
          "chat-ui: BUILD_VERSION is required for a build (the version /version reports)",
        );
    },
    transformIndexHtml() {
      return [
        {
          tag: "meta",
          attrs: { name: BUILD_VERSION_META, content: version },
          injectTo: "head",
        },
      ];
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: BUILD_VERSION_FILE,
        source: JSON.stringify({ version }) + "\n",
      });
    },
  };
}
