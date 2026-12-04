import type { Plugin } from "vite";

// chrome-devtools-mcp discovers React inspection and profiling tools that the
// page registers. The hook must be installed before React loads, so the dev
// server puts it ahead of the app entry; a build never includes it.
export function reactDevtoolsMcp(): Plugin {
  return {
    name: "react-devtools-mcp",
    apply: "serve",
    // "pre" runs before Vite's own HTML step, which then resolves the bare
    // import; injected later, the browser gets the bare name and fails.
    transformIndexHtml: {
      order: "pre",
      handler: () => [
        {
          tag: "script",
          attrs: { type: "module" },
          children: 'import "react-devtools-cdt-mcp/register";',
          injectTo: "head-prepend",
        },
      ],
    },
  };
}
