export function isCrossOriginHref(href: string | undefined): boolean {
  if (!href) return false;
  try {
    return (
      new URL(href, window.location.href).origin !== window.location.origin
    );
  } catch {
    return false;
  }
}
