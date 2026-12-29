import "server-only";
import type { Metadata } from "next";
import { seoDefaults } from "@/data/seo";
import { site } from "@/data/site";
import { cleanPath, toPublic, type Addresses } from "@/lib/addresses";
import type { PageSeo, SeoSettings } from "@/lib/admin/seo-form";
import { connectDB, hasDatabase } from "./db";
import { RedirectModel, SeoPageModel, SeoRecordModel } from "./models/Seo";

/** How long the saved SEO is kept in memory, and how long to wait after a failed read (milliseconds). */
const KEEP_MS = 60_000;
const RETRY_MS = 30_000;

type StoredRedirect = { id: string; from: string; to: string; permanent: boolean };
export type SeoStore = { settings: SeoSettings; pages: Record<string, Partial<PageSeo>>; addresses: Addresses; redirects: StoredRedirect[] };

const EMPTY: SeoStore = { settings: seoDefaults, pages: {}, addresses: {}, redirects: [] };

// Kept on globalThis so proxy.ts and the pages share one copy, and a save in the admin refreshes both.
type Cache = { value?: SeoStore; loading?: Promise<SeoStore>; at: number; failedAt: number };
const globalCache = globalThis as unknown as { __kpSeo?: Cache };
const cache: Cache = globalCache.__kpSeo ?? (globalCache.__kpSeo = { at: 0, failedAt: 0 });

async function load(): Promise<SeoStore> {
  await connectDB();
  const [record, pages, redirects] = await Promise.all([
    SeoRecordModel.findOne({ key: "settings" }).lean<{ value?: Partial<SeoSettings> }>(),
    SeoPageModel.find().lean<{ path: string; seo?: Partial<PageSeo> }[]>(),
    RedirectModel.find().lean<{ _id: unknown; from: string; to: string; permanent?: boolean | null }[]>(),
  ]);
  return {
    settings: { ...seoDefaults, ...record?.value },
    pages: Object.fromEntries(pages.map((page) => [page.path, page.seo ?? {}])),
    addresses: Object.fromEntries(pages.flatMap((page) => page.seo?.slug ? [[page.path, page.seo.slug]] : [])),
    redirects: redirects.map((item) => ({ id: String(item._id), from: item.from, to: item.to, permanent: item.permanent !== false })),
  };
}

/** Reads the database again and keeps the result. */
function refresh(): Promise<SeoStore> {
  const loading = load().then((value) => {
    // A save during the read clears `loading`, so an outdated copy is not kept.
    if (cache.loading === loading) Object.assign(cache, { value, at: Date.now(), loading: undefined });
    return value;
  }, (error: unknown) => {
    console.error("[seo] Could not read the SEO settings from MongoDB.", error);
    Object.assign(cache, { failedAt: Date.now(), loading: undefined });
    throw error;
  });
  cache.loading = loading;
  return loading;
}

/**
 * Everything saved in /admin/seo. Without a database it is the defaults. If the database cannot be read, the last
 * copy is used; with no copy it throws in production, so a page is never rebuilt with the wrong Google setting
 * (Next.js then keeps serving the page's previous version, and Render keeps the previous deploy).
 */
export async function getSeoStore(): Promise<SeoStore> {
  if (!hasDatabase()) return EMPTY;
  const resting = Date.now() - cache.failedAt < RETRY_MS;
  if (cache.value) {
    // An older copy is used at once and renewed in the background, so visitors never wait for the database.
    if (Date.now() - cache.at > KEEP_MS && !cache.loading && !resting) refresh().catch(() => undefined);
    return cache.value;
  }
  try {
    if (resting) throw new Error("The database could not be reached a moment ago.");
    return await (cache.loading ?? refresh());
  } catch (error) {
    if (process.env.NODE_ENV === "production") throw error;
    return EMPTY;
  }
}

/** Called after every save, so the next page view reads the new values. */
export const clearSeoStore = () => { Object.assign(cache, { value: undefined, loading: undefined, at: 0, failedAt: 0 }); };

/** An absolute address on the live site; full addresses stay as they are. */
export const absolute = (value: string) => new URL(value, site.url).toString();

/** The page's address for visitors, or its preferred (canonical) address when one is set. */
export const pageUrl = (path: string, store: SeoStore) => absolute(toPublic(path, store.addresses));
export const canonicalUrl = (path: string, store: SeoStore) => store.pages[path]?.canonical ? absolute(store.pages[path].canonical) : pageUrl(path, store);

/** Whether Google may list a page. The home page stays listed while the rest of the site is hidden. */
export function isIndexable(path: string, { settings, pages }: SeoStore) {
  const own = pages[path]?.robots;
  return own === "index" || (own !== "noindex" && (settings.siteOpen || path === "/"));
}

/** The redirect for an address, if there is one: an exact match first, then the longest /* rule. */
export function findRedirect(pathname: string, redirects: readonly StoredRedirect[]) {
  const path = cleanPath(pathname);
  const exact = redirects.find((item) => item.from === path);
  if (exact) return { ...exact };
  const rule = redirects.filter((item) => item.from.endsWith("/*") && path.startsWith(item.from.slice(0, -1))).sort((a, b) => b.from.length - a.from.length)[0];
  return rule && { ...rule, to: rule.to.endsWith("/*") ? rule.to.slice(0, -1) + path.slice(rule.from.length - 1) : rule.to };
}

const titleText = (title: Metadata["title"]) => typeof title === "string" ? title : title && "absolute" in title && title.absolute ? title.absolute : undefined;

/** A page's metadata: its built-in words (`base`) with everything set for it in /admin/seo on top. */
export async function withSeo(path: string, base: Metadata = {}): Promise<Metadata> {
  const store = await getSeoStore();
  const { settings, pages } = store;
  const own = pages[path] ?? {};
  const url = canonicalUrl(path, store);
  const title = own.title || titleText(base.title);
  const shareTitle = own.ogTitle || own.title || base.openGraph?.title || title;
  const description = own.description || base.description || settings.defaultDescription || site.description;
  const shareDescription = own.ogDescription || own.description || base.openGraph?.description || description;
  const image = own.ogImage || settings.shareImage;
  const images = own.ogImage || !base.openGraph?.images ? (image ? [{ url: absolute(image) }] : undefined) : base.openGraph.images;
  const keywords = [own.focusKeyword ?? "", ...(own.secondaryKeywords ?? "").split("\n")].filter(Boolean);
  return {
    ...base,
    ...(own.title ? { title: { absolute: own.title } } : {}),
    description,
    ...(keywords.length > 0 ? { keywords } : {}),
    alternates: { canonical: url },
    robots: { index: isIndexable(path, store), follow: true },
    openGraph: { siteName: site.name, locale: "en_IN", ...base.openGraph, title: shareTitle, description: shareDescription, url, images },
    twitter: {
      card: own.twitterCard || "summary_large_image", title: shareTitle, description: shareDescription,
      ...(settings.twitterSite ? { site: settings.twitterSite } : {}),
      images: own.ogImage || !base.twitter?.images ? (image ? [absolute(image)] : undefined) : base.twitter.images,
    },
  };
}