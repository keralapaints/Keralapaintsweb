import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { cleanPath, toInternal, toPublic } from "@/lib/addresses";
import { RedirectModel } from "@/lib/server/models/Seo";
import { findRedirect, getSeoStore } from "@/lib/server/seo-store";
import { SESSION_COOKIE, readSession } from "@/lib/server/session";

/** /admin needs a valid session cookie, else it goes to the login page. Every admin page and save also checks the
 *  user against the database (lib/server/auth requireUser), so this is the first lock, not the only one. */
async function adminProxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let response = NextResponse.next();
  if (!pathname.startsWith("/admin/login")) {
    const session = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
    if (!session) {
      const login = new URL("/admin/login/", request.url);
      login.searchParams.set("next", `${pathname}${search}`);
      response = NextResponse.redirect(login);
    }
  }
  // The admin is never for search engines.
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

/**
 * Runs before every page:
 * - redirects added in /admin/seo (301 or 302);
 * - pages whose address was changed there: the new address shows the page, the original one moves to it (301);
 * - product and category addresses have one spelling: capital letters move to the lowercase address (301).
 */
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/")) return NextResponse.next();
  if (pathname.startsWith("/admin")) return adminProxy(request);

  // If the database cannot be read, the site keeps working at its original addresses.
  const { redirects, addresses } = await getSeoStore().catch(() => ({ redirects: [], addresses: {} }));
  const move = (to: string, status: 301 | 302) => {
    const target = new URL(to, request.url);
    // Campaign tags (utm_…, gclid) follow the visitor to the new address.
    if (!target.search) target.search = search;
    return NextResponse.redirect(target, status);
  };

  const redirect = findRedirect(pathname, redirects);
  if (redirect) {
    event.waitUntil(RedirectModel.updateOne({ _id: redirect.id }, { $inc: { hits: 1 } }).exec().catch(() => undefined));
    return move(redirect.to, redirect.permanent ? 301 : 302);
  }

  const address = pathname.toLowerCase().startsWith("/products") ? cleanPath(pathname) : pathname;
  const own = toInternal(address, addresses);
  const live = toPublic(own, addresses);
  if (live !== pathname) return move(live, 301);
  return own === pathname ? NextResponse.next() : NextResponse.rewrite(new URL(`${own}${search}`, request.url));
}

// Every page address, but not Next's own files or the site's media.
export const config = { matcher: ["/((?!_next/|frames/|films/|stills/|images/|robots\\.txt|sitemap\\.xml|favicon\\.ico).*)"] };