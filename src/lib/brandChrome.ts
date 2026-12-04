import type { ProductBranding } from "@/lib/runtimeConfig";

// A <meta name=…> in the page head, written or removed.
function setHeadMeta(name: string, content: string): void {
  let meta = document.head.querySelector<HTMLMetaElement>(
    `meta[name='${name}']`,
  );
  if (!content) {
    meta?.remove();
    return;
  }
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = name;
    document.head.appendChild(meta);
  }
  meta.content = content;
}

export function applyBrandChrome(p: ProductBranding): void {
  document.title = p.name || "AI Assistant";
  // What a search engine shows and whether it may index the address: the
  // provider's tagline, and its hideFromSearch choice (unset: indexed).
  // index.html is one file for every provider, so both are set here, after
  // the address's brand is known; crawlers that run scripts read them.
  setHeadMeta("description", p.tagline);
  setHeadMeta("robots", p.hideFromSearch ? "noindex" : "");

  const href = p.faviconUrl || p.logoUrl;
  if (!href) return;
  let link = document.head.querySelector<HTMLLinkElement>("link[rel='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = href;
}
