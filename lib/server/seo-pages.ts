import "server-only";
import type { MetadataRoute } from "next";
import { blogCopy } from "@/data/blog";
import { productCategories, productsOverviewCopy } from "@/data/categories";
import { COLOURS_PATH, colourPaletteCopy } from "@/data/colours";
import { outletsCopy } from "@/data/outlets";
import { site } from "@/data/site";
import { BLOG_PATH, blogPostPages, productById } from "@/lib/blog/blog-data";
import { OUTLETS_PATH } from "@/lib/outlets/outlets";
import { PRODUCTS_BASE, categoryPath, productPath } from "@/lib/product/product-urls";
import { getProductPages } from "./products-repo";

/** A page of the website, as the SEO admin, the sitemap and the site check see it. */
export type SeoPageEntry = {
  /** Its own path in the code; the address visitors see may be different (lib/addresses). */
  path: string;
  type: "Page" | "Category" | "Product" | "Blog";
  label: string;
  /** Its built-in SEO title, description and share image, used where nothing is set in the admin. */
  title: string;
  description: string;
  image?: string;
  /** A product's id: its SEO title and description are saved with the product, so both forms show the same words. */
  productKey?: string;
  /** For the sitemap. */
  modified?: string;
  priority: number;
  frequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;
};

/** Every public page. New kinds of page only need adding here. */
export async function listSeoPages(): Promise<SeoPageEntry[]> {
  // A product whose category was removed from data/categories.ts has no page.
  const products = (await getProductPages()).filter((product) => product.categorySlug);
  const page = (path: string, label: string, copy: { seoTitle: string; seoDescription: string }, priority: number): SeoPageEntry =>
    ({ path, type: "Page", label, title: copy.seoTitle, description: copy.seoDescription, priority, frequency: "monthly" });
  return [
    page("/", "Home", { seoTitle: site.title, seoDescription: site.description }, 1),
    page(PRODUCTS_BASE, "Products", productsOverviewCopy, .9),
    page(OUTLETS_PATH, "Find an Outlet", outletsCopy, .7),
    page(COLOURS_PATH, "Colour Palette", colourPaletteCopy, .7),
    { ...page(BLOG_PATH, "Blog", blogCopy.index, .6), frequency: "weekly" },
    ...productCategories.filter((category) => products.some((product) => product.categorySlug === category.slug))
      .map((category): SeoPageEntry => ({ ...page(categoryPath(category.slug), category.name, category, .8), type: "Category" })),
    ...products.map((product): SeoPageEntry => ({
      ...page(productPath(product.slug, product.categorySlug || undefined), product.name, product, .8),
      type: "Product", image: product.bucket ?? product.poster, productKey: product.id,
    })),
    ...blogPostPages.map((post): SeoPageEntry => {
      const hero = productById(post.heroProduct);
      return { ...page(post.path, post.title, post, .6), type: "Blog", image: hero?.bucket ?? hero?.poster, modified: post.updated ?? post.published };
    }),
  ];
}