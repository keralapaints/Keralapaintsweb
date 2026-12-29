import "server-only";
import { site } from "@/data/site";
import { DESCRIPTION_IDEAL, TITLE_IDEAL, hasKeyword } from "@/lib/admin/seo-form";
import { toPublic } from "@/lib/addresses";
import { connectDB } from "./db";
import { SeoRecordModel } from "./models/Seo";
import { listSeoPages, type SeoPageEntry } from "./seo-pages";
import { getSeoStore, type SeoStore } from "./seo-store";

/** Pages opened at once, and how long to wait for each (milliseconds). */
const AT_ONCE = 4;
const TIMEOUT_MS = 20_000;

/** What the site check found on one page. */
type PageCheck = { path: string; status: number; title: string; description: string; h1: string[]; missingAlt: number; schema: string[]; links: string[] };
export type Audit = { ranAt: string; pages: PageCheck[]; broken: string[]; sitemap: number; robots: boolean };

export const CHECKS = {
  status: { label: "Pages that do not open", level: "error" },
  description: { label: "Missing meta descriptions", level: "error" },
  alt: { label: "Missing image ALT text", level: "error" },
  title: { label: "Missing or duplicate SEO titles", level: "error" },
  link: { label: "Broken links", level: "error" },
  heading: { label: "Missing or repeated main heading (H1)", level: "warning" },
  length: { label: "Titles or descriptions too long for Google", level: "warning" },
  keyword: { label: "Focus keyword suggestions", level: "tip" },
} as const;
export type Issue = { check: keyof typeof CHECKS; path: string; text: string };

const decode = (text: string) => text.replace(/<[^>]+>/g, "").replace(/&quot;/g, "\"").replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const all = (html: string, pattern: RegExp) => [...html.matchAll(pattern)].map((match) => match[1]);

/** Opens an address on this same server. */
async function open(address: string) {
  try {
    const response = await fetch(`http://127.0.0.1:${process.env.PORT || 3000}${address}`, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    return { status: response.status, body: await response.text() };
  } catch {
    return { status: 0, body: "" };
  }
}

async function inBatches<T, R>(items: readonly T[], run: (item: T) => Promise<R>) {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += AT_ONCE) results.push(...await Promise.all(items.slice(start, start + AT_ONCE).map(run)));
  return results;
}

/** Every @type in a page's structured data, each once. */
function schemaTypes(html: string) {
  const types = all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).flatMap((json) => {
    try { return ([JSON.parse(json)].flat() as { "@type"?: string }[]).map((item) => item["@type"] ?? ""); } catch { return []; }
  });
  return [...new Set(types.filter(Boolean))];
}

function readPage(path: string, status: number, body: string): PageCheck {
  const html = body.replace(/<script(?! type="application\/ld)[\s\S]*?<\/script>/g, "");
  const links = all(html, /<a\b[^>]*?\shref="([^"]+)"/g)
    .map((href) => decode(href).replace(site.url, "").split(/[?#]/)[0])
    .filter((href) => href.startsWith("/") && !href.startsWith("//") && !/^\/(admin|api)\b/.test(href));
  return {
    path, status, schema: schemaTypes(html), links: [...new Set(links)],
    title: decode(all(html, /<title>([\s\S]*?)<\/title>/g)[0] ?? ""),
    description: decode(all(html, /<meta name="description" content="([^"]*)"/g)[0] ?? ""),
    h1: all(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/g).map(decode),
    missingAlt: (html.match(/<img\b[^>]*>/g) ?? []).filter((tag) => !/\salt=/.test(tag)).length,
  };
}

/** The site check: opens every page the way a visitor does, then every link found on them, and saves the result. */
export async function runAudit() {
  const [store, entries] = await Promise.all([getSeoStore(), listSeoPages()]);
  const pages = await inBatches(entries, async ({ path }) => {
    const { status, body } = await open(toPublic(path, store.addresses));
    return readPage(path, status, body);
  });
  const known = new Set(pages.filter((page) => page.status === 200).map((page) => toPublic(page.path, store.addresses)));
  const links = [...new Set(pages.flatMap((page) => page.links))].filter((link) => !known.has(link));
  const broken = (await inBatches(links, async (link) => ({ link, status: (await open(link)).status }))).filter(({ status }) => status === 0 || status >= 400).map(({ link }) => link);
  const [sitemap, robots] = await Promise.all([open("/sitemap.xml"), open("/robots.txt")]);
  const audit: Audit = { ranAt: new Date().toISOString(), pages, broken, sitemap: all(sitemap.body, /(<loc>)/g).length, robots: robots.status === 200 };
  await connectDB();
  await SeoRecordModel.updateOne({ key: "audit" }, { $set: { value: audit } }, { upsert: true });
}

/** The last site check, if one has been run. */
export async function getAudit(): Promise<Audit | null> {
  await connectDB();
  return (await SeoRecordModel.findOne({ key: "audit" }).lean<{ value: Audit }>())?.value ?? null;
}

/** What needs attention, from the last site check and the keywords set in the admin. */
export function findIssues(audit: Audit, entries: readonly SeoPageEntry[], store: SeoStore): Issue[] {
  const issues: Issue[] = [];
  const labels = new Map(entries.map((entry) => [entry.path, entry.label]));
  for (const page of audit.pages.filter((item) => labels.has(item.path))) {
    const add = (check: Issue["check"], text: string) => issues.push({ check, path: page.path, text });
    if (page.status !== 200) { add("status", page.status === 0 ? "The page did not answer in time." : page.status < 400 ? "The address redirects instead of opening the page." : `The page answered with error ${page.status}.`); continue; }
    const twin = audit.pages.find((other) => other.path !== page.path && other.status === 200 && other.title === page.title && labels.has(other.path));
    if (!page.title) add("title", "No SEO title.");
    else if (twin) add("title", `Same SEO title as “${labels.get(twin.path)}”.`);
    if (!page.description) add("description", "No meta description.");
    if (page.missingAlt > 0) add("alt", `${page.missingAlt} image${page.missingAlt > 1 ? "s" : ""} without ALT text.`);
    if (page.h1.length !== 1) add("heading", page.h1.length === 0 ? "No main heading (H1)." : `${page.h1.length} main headings (H1); one is best.`);
    if (page.title.length > TITLE_IDEAL) add("length", `The SEO title has ${page.title.length} characters (ideal: up to ${TITLE_IDEAL}).`);
    if (page.description.length > DESCRIPTION_IDEAL) add("length", `The meta description has ${page.description.length} characters (ideal: up to ${DESCRIPTION_IDEAL}).`);
    const keyword = store.pages[page.path]?.focusKeyword;
    if (!keyword) add("keyword", "No focus keyword set.");
    else {
      const missing = [["SEO title", page.title], ["meta description", page.description], ["main heading", page.h1.join(" ")]].filter(([, text]) => !hasKeyword(text, keyword)).map(([name]) => name);
      if (missing.length > 0) add("keyword", `“${keyword}” is not in the ${missing.join(", ")}.`);
    }
  }
  // A link in the menu or footer is on every page, so each broken link is listed once.
  for (const link of audit.broken) {
    const [first, ...others] = audit.pages.filter((page) => labels.has(page.path) && page.links.includes(link));
    if (first) issues.push({ check: "link", path: first.path, text: `Links to ${link}, which does not exist${others.length > 0 ? ` (so do ${others.length} other page${others.length > 1 ? "s" : ""})` : ""}.` });
  }
  return issues;
}