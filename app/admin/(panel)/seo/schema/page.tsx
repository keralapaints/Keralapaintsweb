import type { Metadata } from "next";
import Link from "next/link";
import { SeoSettingsForm } from "@/components/admin/SeoSettingsForm";
import { requireUser } from "@/lib/server/auth";
import { getAudit } from "@/lib/server/seo-audit";
import { listSeoPages } from "@/lib/server/seo-pages";
import { getSeoStore } from "@/lib/server/seo-store";

export const metadata: Metadata = { title: "Schema" };

/** The schema manager: the company's details, and the structured data on each page. */
export default async function SchemaManager() {
  const user = await requireUser(["editor"]);
  const [{ settings }, pages, audit] = await Promise.all([getSeoStore(), listSeoPages(), getAudit()]);
  return <>
    {user.role === "admin" && <SeoSettingsForm group="schema" initial={settings} />}
    <section className="ad-panel ad-form">
      <h2>Structured data on each page</h2>
      <p>{audit ? "As found by the last site check. Edit a page to add more or switch its automatic data off." : "Run the site check on the Overview tab to see it."}</p>
      {audit && <div className="ad-table-wrap"><table className="ad-table">
        <thead><tr><th>Page</th><th>Types</th><th><span className="sr-only">Edit</span></th></tr></thead>
        <tbody>{pages.map((page) => <tr key={page.path}>
          <td><strong>{page.label}</strong><span>{page.type}</span></td>
          <td>{audit.pages.find((item) => item.path === page.path)?.schema.map((type) => <span className="ad-badge ad-badge--live" key={type}>{type}</span>)}</td>
          <td><Link className="ad-link" href={`/admin/seo/pages/edit/?path=${encodeURIComponent(page.path)}`}>Edit</Link></td>
        </tr>)}</tbody>
      </table></div>}
    </section>
  </>;
}