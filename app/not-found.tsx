import type { Metadata } from "next";
import { NotFoundBeacon } from "@/components/site/NotFoundBeacon";
import { notFoundCopy as copy } from "@/data/seo";
import { site } from "@/data/site";
import { BRAND_LOGO } from "@/lib/preload";

export const metadata: Metadata = { title: copy.title, robots: { index: false, follow: true } };

/** Shown for any address that does not exist. Kept light: Next.js sends it along with every page. */
export default function NotFound() {
  return <main id="main-content" className="nf-page">
    <NotFoundBeacon />
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className="nf-logo" src={BRAND_LOGO} alt={site.logoAlt} width={820} height={500} />
    <p className="nf-eyebrow">{copy.eyebrow}</p>
    <h1>{copy.heading}<em aria-hidden="true">.</em></h1>
    <p>{copy.body}</p>
    <ul>{copy.links.map((link) => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul>
  </main>;
}