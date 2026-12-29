import { site } from "@/data/site";
import { toPublic } from "@/lib/addresses";
import type { SeoSettings } from "@/lib/admin/seo-form";
import { toJsonLd } from "@/lib/product/template-schema";
import { absolute, getSeoStore } from "@/lib/server/seo-store";

/** The home page's structured data: the website and the company behind it, from /admin/seo/schema. */
function organisationSchema(settings: SeoSettings) {
  const address = { streetAddress: settings.orgStreet, addressLocality: settings.orgCity, postalCode: settings.orgPostcode };
  const profiles = settings.orgProfiles.split("\n").filter(Boolean);
  return [
    { "@context": "https://schema.org", "@type": "WebSite", "@id": `${site.url}/#website`, name: site.name, url: site.url, publisher: { "@id": `${site.url}/#organization` } },
    {
      "@context": "https://schema.org", "@type": "Organization", "@id": `${site.url}/#organization`, name: settings.orgName || site.name, url: site.url,
      ...(settings.orgLogo ? { logo: absolute(settings.orgLogo) } : {}),
      ...(settings.orgPhone ? { telephone: settings.orgPhone } : {}),
      ...(settings.orgEmail ? { email: settings.orgEmail } : {}),
      ...(Object.values(address).some(Boolean) ? { address: { "@type": "PostalAddress", ...address, addressRegion: "Kerala", addressCountry: "IN" } } : {}),
      ...(profiles.length > 0 ? { sameAs: profiles } : {}),
    },
  ];
}

/** A page's structured data: its built-in data (unless switched off) and anything added for it in /admin/seo. */
export async function PageSchema({ path, data = [] }: { path: string; data?: readonly object[] }) {
  const { settings, pages, addresses } = await getSeoStore();
  const own = pages[path];
  const custom: object[] = own?.schema ? JSON.parse(own.schema) : [];
  const list = [...(own?.autoSchema === false ? [] : [...(path === "/" ? organisationSchema(settings) : []), ...data]), ...custom];
  if (list.length === 0) return null;
  // Addresses changed in the admin are changed inside the structured data too.
  const json = JSON.parse(JSON.stringify(list), (_, value) =>
    typeof value === "string" && value.startsWith(`${site.url}/`) ? site.url + toPublic(value.slice(site.url.length), addresses) : value);
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(json) }} />;
}