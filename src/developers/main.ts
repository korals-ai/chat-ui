import "swagger-ui-dist/swagger-ui.css";
import SwaggerUIBundle from "swagger-ui-dist/swagger-ui-bundle.js";

const select = document.getElementById("service") as HTMLSelectElement;
const fallback = document.getElementById("fallback") as HTMLElement;

function render(apiBase: string, service: string): void {
  SwaggerUIBundle({
    url: `${apiBase}/api/openapi/${service}.json`,
    dom_id: "#swagger-ui",
    deepLinking: true,
    tryItOutEnabled: true,
    persistAuthorization: true,
  });
}

fetch("/config.json")
  .then((r) => r.json() as Promise<{ apiBaseUrl?: string }>)
  .then((cfg) => {
    const apiBase = cfg.apiBaseUrl ?? "";
    select.addEventListener("change", () => render(apiBase, select.value));
    render(apiBase, select.value);
  })
  .catch(() => {
    fallback.style.display = "block";
  });
