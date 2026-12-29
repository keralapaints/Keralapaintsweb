import type { Metadata } from "next";
import Link from "next/link";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { site } from "@/data/site";
import { requireUser } from "@/lib/server/auth";
import { CHECKS, findIssues, getAudit, type Issue } from "@/lib/server/seo-audit";
import { listSeoPages } from "@/lib/server/seo-pages";
import { getSeoStore, isIndexable } from "@/lib/server/seo-store";
import { checkSite } from "./actions";

export const metadata: Metadata = { title: "SEO" };

const LEVELS = { error: "Errors", warning: "Warnings", tip: "Recommendations" } as const;
const editPage = (path: string) => `/admin/seo/pages/edit/?path=${encodeURIComponent(path)}`;

/** The SEO dashboard: numbers, the health checklist and everything the last site check found. */
export default async function SeoOverview() {
  await requireUser(["editor"]);
  const [store, pages, audit] = await Promise.all([getSeoStore(), listSeoPages(), getAudit()]);
  const issues = audit ? findIssues(audit, pages, store) : [];
  const checks = Object.keys(CHECKS) as Issue["check"][];
  const serious = issues.filter((issue) => CHECKS[issue.check].level !== "tip").length;
  const withSchema = audit?.pages.filter((page) => page.schema.length > 0).length ?? 0;
  const labels = new Map(pages.map((page) => [page.path, page.label]));
  const technical = [
    { label: "XML sitemap", ok: Boolean(audit?.sitemap), text: audit?.sitemap === 1 ? "1 page listed" : `${audit?.sitemap ?? 0} pages listed` },
    { label: "robots.txt", ok: Boolean(audit?.robots), text: "Active" },
    { label: "HTTPS", ok: site.url.startsWith("https://"), text: "Active" },
    { label: "Structured data", ok: withSchema > 0, text: `On ${withSchema} of ${audit?.pages.length ?? 0} pages` },
    { label: "Google Analytics", ok: Boolean(store.settings.ga4Id), text: store.settings.ga4Id },
    { label: "Search Console", ok: Boolean(store.settings.googleVerification), text: "Code added" },
  ];
  return <>
    {!store.settings.siteOpen && <p className="ad-notice ad-notice--warn">The site is hidden from Google, except the home page. When you are ready, open it in Global settings.</p>}
    <ul className="ad-stats">
      <li><strong>{pages.length}</strong><span>Pages</span></li>
      <li><strong>{pages.filter((page) => isIndexable(page.path, store)).length}</strong><span>Open to Google</span></li>
      <li><strong>{audit ? serious : "–"}</strong><span>SEO issues</span></li>
      <li><strong>{store.redirects.length}</strong><span>Redirects</span></li>
    </ul>
    <form action={checkSite} className="ad-actions-row">
      <SubmitButton className="ad-button ad-button--primary" pending="Checking every page…">Run site check</SubmitButton>
      <small>{audit ? `Last run ${new Date(audit.ranAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}` : "Not run yet. It opens every page and link and takes up to a minute."}</small>
    </form>
    {audit && <div className="ad-grid">
      <section className="ad-panel">
        <h2>SEO health</h2>
        <ul className="ad-status">{checks.map((check) => {
          const count = issues.filter((issue) => issue.check === check).length;
          return <li key={check}><span>{CHECKS[check].label}</span><em data-level={count > 0 ? CHECKS[check].level : "ok"}>{count > 0 ? count : "None"}</em></li>;
        })}</ul>
      </section>
      <section className="ad-panel">
        <h2>Technical SEO</h2>
        <ul className="ad-status">{technical.map((item) => <li key={item.label}><span>{item.label}</span><em data-level={item.ok ? "ok" : "warning"}>{item.ok ? item.text : "Not set"}</em></li>)}</ul>
      </section>
    </div>}
    {(Object.keys(LEVELS) as (keyof typeof LEVELS)[]).map((level) => {
      const list = issues.filter((issue) => CHECKS[issue.check].level === level);
      return list.length > 0 && <details className="ad-panel ad-advanced" key={level} open={level !== "tip"}>
        <summary><h2>{LEVELS[level]} ({list.length})</h2></summary>
        <ul className="ad-status">{list.map((issue) => <li key={`${issue.path} ${issue.text}`}><span><strong>{labels.get(issue.path)}</strong> {issue.text}</span><Link className="ad-link" href={editPage(issue.path)}>Edit SEO</Link></li>)}</ul>
      </details>;
    })}
    <section className="ad-panel">
      <h2>Reports</h2>
      <p>Visits, searches and rankings are in Google’s own tools.</p>
      <div className="ad-actions-row ad-links">
        <a className="ad-button" href="https://analytics.google.com/" target="_blank" rel="noopener noreferrer">Google Analytics ↗</a>
        <a className="ad-button" href={`https://search.google.com/search-console?resource_id=${encodeURIComponent(`${site.url}/`)}`} target="_blank" rel="noopener noreferrer">Search Console ↗</a>
        <a className="ad-button" href={`https://pagespeed.web.dev/analysis?url=${encodeURIComponent(site.url)}`} target="_blank" rel="noopener noreferrer">PageSpeed ↗</a>
        <a className="ad-button" href={`https://search.google.com/test/rich-results?url=${encodeURIComponent(site.url)}`} target="_blank" rel="noopener noreferrer">Rich results test ↗</a>
      </div>
    </section>
  </>;
}