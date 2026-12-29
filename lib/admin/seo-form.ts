import type { seoDefaults } from "@/data/seo";

/** The SEO admin's data, shared by its forms (browser) and save actions (server), so it imports nothing from the server. */
export type SeoSettings = typeof seoDefaults;

/** What can be set for one page. Empty fields use the page's built-in words. */
export type PageSeo = {
  /** The last part of the page address, when it has been changed. */
  slug: string;
  title: string;
  description: string;
  focusKeyword: string;
  /** One keyword per line. */
  secondaryKeywords: string;
  canonical: string;
  /** "" follows the site switch; "index" and "noindex" always win over it. */
  robots: "" | "index" | "noindex";
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterCard: "summary_large_image" | "summary";
  /** Whether the page's built-in structured data is on, and any extra JSON-LD. */
  autoSchema: boolean;
  schema: string;
};

export const emptyPageSeo: PageSeo = {
  slug: "", title: "", description: "", focusKeyword: "", secondaryKeywords: "", canonical: "", robots: "", ogTitle: "",
  ogDescription: "", ogImage: "", twitterCard: "summary_large_image", autoSchema: true, schema: "",
};

/** The lengths Google usually shows in full, in characters. */
export const TITLE_IDEAL = 60;
export const DESCRIPTION_IDEAL = 160;

/** Whether a text contains every word of a keyword, in any order. */
export const hasKeyword = (text: string, keyword: string) =>
  keyword.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.toLowerCase().includes(word));

export type SettingField = { key: keyof SeoSettings; label: string; hint?: string; placeholder?: string; rows?: number; code?: boolean };
export type SettingGroup = "settings" | "schema" | "robots";

/** Every settings form in /admin/seo, field by field. `siteOpen` is a switch; the rest are text. */
export const SETTING_FORMS: Record<SettingGroup, readonly { title: string; intro?: string; fields: readonly SettingField[] }[]> = {
  settings: [
    { title: "Google visibility", fields: [
      { key: "siteOpen", label: "Open the site to Google", hint: "Off: only the home page and pages set to “Show in Google” can appear in search. On: every page can, except those set to “Hide from Google”." },
    ] },
    { title: "Defaults", intro: "Used by pages that have nothing of their own.", fields: [
      { key: "titleTemplate", label: "Title template", hint: "%s is replaced by the page’s name." },
      { key: "shareImage", label: "Share image", hint: "Shown when a link is shared. 1200 × 630 px works best. An address on this site or a full https:// address." },
      { key: "defaultDescription", label: "Meta description", rows: 3 },
      { key: "twitterSite", label: "X (Twitter) account", placeholder: "@keralapaints" },
    ] },
    { title: "Analytics and verification", intro: "Paste the code or the whole meta tag; only the code is kept.", fields: [
      { key: "ga4Id", label: "Google Analytics 4 ID", placeholder: "G-XXXXXXXXXX", hint: "Counts visits on every page except the admin." },
      { key: "googleVerification", label: "Google Search Console code" },
      { key: "bingVerification", label: "Bing Webmaster code" },
      { key: "facebookVerification", label: "Facebook domain verification" },
    ] },
  ],
  schema: [
    { title: "Organisation", intro: "Tells Google who runs the site. Added to the home page.", fields: [
      { key: "orgName", label: "Name" },
      { key: "orgLogo", label: "Logo", hint: "Google asks for at least 112 × 112 px." },
      { key: "orgPhone", label: "Phone", placeholder: "+91 98765 43210" },
      { key: "orgEmail", label: "Email" },
      { key: "orgStreet", label: "Street address" },
      { key: "orgCity", label: "Town or city" },
      { key: "orgPostcode", label: "PIN code" },
      { key: "orgProfiles", label: "Social profiles (one per line)", rows: 4, placeholder: "https://www.instagram.com/…" },
    ] },
  ],
  robots: [
    { title: "robots.txt", intro: "Tells search engines which addresses not to open. Leave it empty for the standard file. The sitemap line is added for you.", fields: [
      { key: "robotsTxt", label: "Content", rows: 8, code: true, placeholder: "User-agent: *\nDisallow: /admin\nDisallow: /api/" },
    ] },
  ],
};

/** Starting points for a page's extra structured data. */
export const SCHEMA_TEMPLATES: Record<string, object> = {
  FAQ: { "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: "Question?", acceptedAnswer: { "@type": "Answer", text: "Answer." } }] },
  Article: { "@type": "Article", headline: "Headline", image: ["https://keralapaints.com/stills/14.webp"], datePublished: "2026-01-31", author: { "@type": "Organization", name: "Kerala Paints" } },
  Video: { "@type": "VideoObject", name: "Title", description: "Description", thumbnailUrl: "https://keralapaints.com/stills/14.webp", uploadDate: "2026-01-31", contentUrl: "https://" },
  "Local business": { "@type": "LocalBusiness", name: "Kerala Paints", telephone: "+91", address: { "@type": "PostalAddress", streetAddress: "", addressLocality: "", postalCode: "", addressCountry: "IN" } },
};