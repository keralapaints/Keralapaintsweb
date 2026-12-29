/**
 * Page addresses changed in /admin/seo: a page's own path in the code → the last part of its new address, e.g.
 * { "/products/wall-primers": "primer" }. Pages inside it move with it: /products/primer/prime-gold.
 */
export type Addresses = Readonly<Record<string, string>>;

/** The address visitors see for a page's own path. Links to other sites and #anchors come back unchanged. */
export function toPublic(path: string, addresses: Addresses) {
  if (!path.startsWith("/")) return path;
  const end = path.search(/[?#]/);
  const pathname = end < 0 ? path : path.slice(0, end);
  let own = "";
  const parts = pathname.split("/").filter(Boolean).map((part) => {
    own += `/${part}`;
    return addresses[own] ?? part;
  });
  return `/${parts.join("/")}${end < 0 ? "" : path.slice(end)}`;
}

/** The page's own path for an address in the browser, whether that is the new address or the original one. */
export function toInternal(address: string, addresses: Addresses) {
  let own = "";
  for (const part of address.split("/").filter(Boolean)) {
    const parent = own;
    own = Object.keys(addresses).find((path) => addresses[path] === part && path.slice(0, path.lastIndexOf("/")) === parent) ?? `${parent}/${part}`;
  }
  return own || "/";
}

/** One spelling per address, for comparing: decoded, lowercase, no trailing slash. */
export function cleanPath(value: string) {
  let path = value.trim().split(/[?#]/)[0];
  try { path = decodeURI(path); } catch { /* A badly encoded address is compared as it was typed. */ }
  return path.toLowerCase().replace(/\/+$/, "") || "/";
}