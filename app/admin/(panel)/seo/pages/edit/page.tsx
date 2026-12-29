import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoPageForm } from "@/components/admin/SeoPageForm";
import { toPublic } from "@/lib/addresses";
import { emptyPageSeo } from "@/lib/admin/seo-form";
import { requireUser } from "@/lib/server/auth";
import { listSeoPages } from "@/lib/server/seo-pages";
import { getSeoStore } from "@/lib/server/seo-store";

export const metadata: Metadata = { title: "Edit page SEO" };

export default async function EditPageSeo({ searchParams }: { searchParams: Promise<{ path?: string }> }) {
  await requireUser(["editor"]);
  const [{ path }, store, pages] = await Promise.all([searchParams, getSeoStore(), listSeoPages()]);
  const page = pages.find((item) => item.path === path);
  if (!page) notFound();
  const address = toPublic(page.path, store.addresses);
  const saved = store.pages[page.path];
  // A product's title and description are stored with the product, so they are filled in rather than shown in grey.
  const initial = { ...emptyPageSeo, ...saved, ...(page.productKey ? { title: saved?.title || page.title, description: saved?.description || page.description } : {}) };
  return <>
    <div className="ad-page-head">
      <div><h2>{page.label}</h2></div>
      <a className="ad-button" href={address} target="_blank" rel="noopener noreferrer">View page ↗</a>
    </div>
    <SeoPageForm key={page.path} path={page.path} folder={address.slice(0, address.lastIndexOf("/") + 1)} ownSlug={page.path.split("/").pop() ?? ""} initial={initial}
      defaults={{ title: page.title, description: page.description, image: page.image ?? store.settings.shareImage }} isProduct={Boolean(page.productKey)} />
  </>;
}