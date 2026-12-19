const authPaths = ["/sign-in", "/sign-up"];

export function safeReturnUrl(raw: string | null | undefined, fallback = "/discover"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  try {
    const url = new URL(raw, "http://localhost");
    if (authPaths.includes(url.pathname)) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function signInUrlFor(currentPathWithQuery: string): string {
  const path = currentPathWithQuery.split("?")[0];
  if (authPaths.includes(path)) return "/sign-in";
  return `/sign-in?returnUrl=${encodeURIComponent(safeReturnUrl(currentPathWithQuery, "/discover"))}`;
}

export function returnUrlFromSearch(search: string): string {
  return safeReturnUrl(new URLSearchParams(search).get("returnUrl"));
}
