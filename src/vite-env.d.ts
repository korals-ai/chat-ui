/// <reference types="vite/client" />

declare module "monaco-editor/editor/editor.api" {
  export * from "monaco-editor";
}

declare module "swagger-ui-dist/swagger-ui-bundle.js" {
  const SwaggerUIBundle: (options: Record<string, unknown>) => unknown;
  export default SwaggerUIBundle;
}
