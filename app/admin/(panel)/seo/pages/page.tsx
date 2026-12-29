import type { Metadata } from "next";
import Link from "next/link";
import { toPublic } from "@/lib/addresses";
import { requireUser } from "@/lib/server/auth";
import { listSeoPages } from "@/lib/server/seo-pages";
import { getSeoStore, isIndexable } from "@/lib/server/seo-store";

export const metadata: Metadata = { title: "SEO pages" };

/** Every page of the website, each linking to its SEO form. */
export default async function SeoPages() {
  await requireUser(["editor"]);
  const [store, pages] = await Promise.all([getSeoStore(), listSeoPages()]);
  return <section className="ad-panel ad-table-wrap">
    <table className="ad-table">
      <thead><tr><th>Page</th><th>SEO title</th><th>Focus keyword</th><th>Google</th><th><span className="sr-only">Edit</span></th></tr></thead>
      <tbody>{pages.map((page) => <tr key={page.path}>
        <td><strong>{page.label}</strong><span>{toPublic(page.path, store.addresses)}</span></td>
        <td>{store.pages[page.path]?.title || page.title}<span>{page.type}</span></td>
        <td>{store.pages[page.path]?.focusKeyword || <em>Not set</em>}</td>
        <td>{isIndexable(page.path, store) ? <span className="ad-badge ad-badge--live">Shown</span> : <span className="ad-badge">Hidden</span>}</td>
        <td><Link className="ad-link" href={`/admin/seo/pages/edit/?path=${encodeURIComponent(page.path)}`}>Edit</Link></td>
      </tr>)}</tbody>
    </table>
  </section>;
}