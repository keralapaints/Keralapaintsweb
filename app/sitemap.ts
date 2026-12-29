import type { MetadataRoute } from "next";
import { listSeoPages } from "@/lib/server/seo-pages";
import { canonicalUrl, getSeoStore, isIndexable, pageUrl } from "@/lib/server/seo-store";

/** Rebuilt at most once an hour, and whenever a product or SEO setting is saved in /admin. */
export const revalidate = 3600;

/** Every page Google may list, at its own address. Hidden pages and pages with another canonical are left out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [store, pages] = await Promise.all([getSeoStore(), listSeoPages()]);
  return pages
    .filter(({ path }) => isIndexable(path, store) && canonicalUrl(path, store) === pageUrl(path, store))
    .map((page) => ({ url: pageUrl(page.path, store), lastModified: page.modified, changeFrequency: page.frequency, priority: page.priority }));
}