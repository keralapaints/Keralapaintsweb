import type { Metadata } from "next";
import Link from "next/link";
import { RedirectForm } from "@/components/admin/RedirectForm";
import { SeoSettingsForm } from "@/components/admin/SeoSettingsForm";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { requireUser } from "@/lib/server/auth";
import { connectDB } from "@/lib/server/db";
import { NotFoundModel, RedirectModel } from "@/lib/server/models/Seo";
import { getSeoStore } from "@/lib/server/seo-store";
import { clearNotFound, deleteRedirect } from "../actions";

export const metadata: Metadata = { title: "Technical SEO" };

type RedirectRow = { _id: unknown; from: string; to: string; permanent: boolean; hits: number };
type MissingRow = { path: string; hits: number; referrer: string; updatedAt: Date };

/** Redirects, the 404 log, the sitemap and robots.txt. */
export default async function TechnicalSeo({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const user = await requireUser(["editor"]);
  await connectDB();
  const [{ from = "" }, { settings }, redirects, missing] = await Promise.all([
    searchParams,
    getSeoStore(),
    RedirectModel.find().sort({ createdAt: -1 }).lean<RedirectRow[]>(),
    NotFoundModel.find().sort({ hits: -1, updatedAt: -1 }).limit(100).lean<MissingRow[]>(),
  ]);
  return <>
    <section className="ad-panel ad-form">
      <h2>Redirects</h2>
      <RedirectForm key={from} from={from} />
      {redirects.length > 0 && <div className="ad-table-wrap"><table className="ad-table">
        <thead><tr><th>Old address</th><th>New address</th><th>Type</th><th>Used</th><th><span className="sr-only">Delete</span></th></tr></thead>
        <tbody>{redirects.map((item) => <tr key={String(item._id)}>
          <td>{item.from}</td><td>{item.to}</td><td>{item.permanent ? "301" : "302"}</td><td>{item.hits}</td>
          <td><form action={deleteRedirect}><input type="hidden" name="id" value={String(item._id)} /><SubmitButton className="ad-text-button" confirm={`Delete the redirect from ${item.from}?`}>Delete</SubmitButton></form></td>
        </tr>)}</tbody>
      </table></div>}
    </section>

    <section className="ad-panel ad-form">
      <h2>Pages not found (404)</h2>
      {missing.length === 0 ? <p>No missing pages recorded. When a visitor opens an address that doesn’t exist, it appears here.</p> : <>
        <div className="ad-table-wrap"><table className="ad-table">
          <thead><tr><th>Address</th><th>Opened</th><th>Last time</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{missing.map((item) => <tr key={item.path}>
            <td>{item.path}{item.referrer && <span>Linked from {item.referrer}</span>}</td>
            <td>{item.hits}×</td>
            <td>{item.updatedAt.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" })}</td>
            <td><div className="ad-actions-row">
              <Link className="ad-link" href={`/admin/seo/technical/?from=${encodeURIComponent(item.path)}`}>Redirect</Link>
              <form action={clearNotFound}><input type="hidden" name="path" value={item.path} /><SubmitButton className="ad-text-button">Dismiss</SubmitButton></form>
            </div></td>
          </tr>)}</tbody>
        </table></div>
        <form action={clearNotFound}><SubmitButton confirm="Clear the whole list?">Clear the list</SubmitButton></form>
      </>}
    </section>

    <section className="ad-panel ad-form">
      <h2>Sitemap</h2>
      <p>Updated by itself with every page that is open to Google. Submit this address once in Search Console: <a className="ad-link" href="/sitemap.xml" target="_blank">/sitemap.xml</a></p>
    </section>

    {user.role === "admin" && <SeoSettingsForm group="robots" initial={settings} />}
  </>;
}