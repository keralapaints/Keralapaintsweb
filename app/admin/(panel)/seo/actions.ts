"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { site } from "@/data/site";
import { cleanPath, toPublic } from "@/lib/addresses";
import { slugify } from "@/lib/admin/product-form";
import { SETTING_FORMS, emptyPageSeo, type PageSeo, type SettingGroup, type SeoSettings } from "@/lib/admin/seo-form";
import { requireUser } from "@/lib/server/auth";
import { connectDB } from "@/lib/server/db";
import { NotFoundModel, RedirectModel, SeoPageModel, SeoRecordModel } from "@/lib/server/models/Seo";
import { ProductModel } from "@/lib/server/models/Product";
import { runAudit } from "@/lib/server/seo-audit";
import { listSeoPages } from "@/lib/server/seo-pages";
import { clearSeoStore, getSeoStore } from "@/lib/server/seo-store";

export type SeoFormState = { errors?: Record<string, string>; message?: string; ok?: string; values?: Record<string, string> };

const FIX = "Please fix the highlighted fields.";
const isAddress = (value: string) => value.startsWith("/") || /^https?:\/\/\S+\.\S+/.test(value);
const lines = (value: string) => value.split("\n").map((line) => line.trim()).filter(Boolean).join("\n");

/** Rebuilds every page, the sitemap and the redirects with the new values. */
function refreshSite() {
  clearSeoStore();
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
}

/** The payload a form sends as JSON, with every text trimmed. */
function readPayload<T extends object>(formData: FormData): Partial<T> {
  const payload = JSON.parse(String(formData.get("payload") ?? "{}")) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(payload).map(([key, value]) => [key, typeof value === "string" ? value.trim() : value])) as Partial<T>;
}

/** Checks a page's extra JSON-LD and returns it as a list with its @context. */
function parseSchema(json: string): { schema: string } | { error: string } {
  if (!json) return { schema: "" };
  try {
    const items = [JSON.parse(json)].flat() as Record<string, unknown>[];
    if (items.some((item) => !item || typeof item !== "object" || !item["@type"])) return { error: "Every item needs an \"@type\", e.g. \"FAQPage\"." };
    return { schema: JSON.stringify(items.map((item) => ({ "@context": "https://schema.org", ...item })), null, 2) };
  } catch (error) {
    return { error: `Not valid JSON: ${error instanceof Error ? error.message : "check commas and quotes"}` };
  }
}

/** Saves the SEO of one page. A changed address keeps the old one working with a 301 redirect. */
export async function savePageSeo(_: SeoFormState, formData: FormData): Promise<SeoFormState> {
  await requireUser(["editor"]);
  const path = String(formData.get("path") ?? "");
  const [entries, store] = await Promise.all([listSeoPages(), getSeoStore()]);
  const entry = entries.find((item) => item.path === path);
  if (!entry) return { message: "This page no longer exists. Go back to the list and try again." };

  const input = { ...emptyPageSeo, ...readPayload<PageSeo>(formData) };
  const ownSlug = path.split("/").pop() ?? "";
  const slug = path === "/" ? "" : slugify(input.slug || ownSlug);
  const seo: PageSeo = {
    ...input, slug: slug === ownSlug ? "" : slug, secondaryKeywords: lines(input.secondaryKeywords),
    robots: input.robots === "index" || input.robots === "noindex" ? input.robots : "",
    twitterCard: input.twitterCard === "summary" ? "summary" : "summary_large_image",
  };

  const errors: Record<string, string> = {};
  if (seo.title.length > 70) errors.title = "Keep the SEO title under 70 characters (about 60 is ideal).";
  if (seo.description.length > 200) errors.description = "Keep the description under 200 characters (about 155 is ideal).";
  if (seo.canonical && !isAddress(seo.canonical)) errors.canonical = "Start with / or https://.";
  if (seo.ogImage && !isAddress(seo.ogImage)) errors.ogImage = "Start with / or https://.";
  const parsed = parseSchema(seo.schema);
  if ("error" in parsed) errors.schema = parsed.error;
  else seo.schema = parsed.schema;
  if (entry.productKey && (!seo.title || !seo.description)) errors[seo.title ? "description" : "title"] = "A product page needs its own.";

  const addresses = Object.fromEntries(Object.entries({ ...store.addresses, [path]: seo.slug }).filter(([, part]) => part));
  const [before, after] = [toPublic(path, store.addresses), toPublic(path, addresses)];
  if (before !== after && entries.some((item) => item.path !== path && [item.path, toPublic(item.path, store.addresses)].includes(after))) errors.slug = "Another page already uses this address.";
  if (/^\/(admin|api|_next|frames|films|stills|images)$/.test(after)) errors.slug = "This address is used by the website itself.";
  if (Object.keys(errors).length > 0) return { errors, message: FIX };

  await connectDB();
  if (entry.productKey) {
    // A product's title and description live with the product, so the product form shows the same words.
    const saved = await ProductModel.updateOne({ key: entry.productKey }, { $set: { "detail.seoTitle": seo.title, "detail.seoDescription": seo.description } });
    if (saved.matchedCount > 0) Object.assign(seo, { title: "", description: "" });
  }
  await SeoPageModel.updateOne({ path }, { $set: { seo } }, { upsert: true });
  if (before !== after) {
    // The page is moving here, so nothing may redirect away from here any more.
    await RedirectModel.deleteMany({ from: { $in: [after, `${after}/*`] } });
    for (const end of entries.some((item) => item.path.startsWith(`${path}/`)) ? ["", "/*"] : [""]) {
      // Older redirects to this page go straight to the new address.
      await RedirectModel.updateMany({ to: before + end }, { $set: { to: after + end } });
      // The original address redirects by itself (proxy.ts); an address set earlier in the admin needs its own rule.
      if (before !== path) await RedirectModel.updateOne({ from: before + end }, { $set: { to: after + end, permanent: true } }, { upsert: true });
    }
  }
  refreshSite();
  return { ok: before === after ? "Saved. The website is updated." : `Saved. The page is now at ${after}, and ${before} redirects to it.` };
}

/** The verification code inside a pasted meta tag or DNS record, or the text itself. */
const codeIn = (value: string) => (value.match(/content=["']([^"']+)/)?.[1] ?? value).replace(/^google-site-verification=/, "").trim();

/** Saves one of the settings forms (Global settings, Schema or robots.txt). Administrators only. */
export async function saveSeoSettings(_: SeoFormState, formData: FormData): Promise<SeoFormState> {
  await requireUser([]);
  const group = String(formData.get("group")) as SettingGroup;
  const input = readPayload<SeoSettings>(formData);
  const values = Object.fromEntries((SETTING_FORMS[group] ?? []).flatMap((form) => form.fields).filter(({ key }) => key in input).map(({ key }) => [key, input[key]])) as Partial<SeoSettings>;

  const errors: Record<string, string> = {};
  if (values.titleTemplate !== undefined && !values.titleTemplate.includes("%s")) errors.titleTemplate = "Keep %s in the template: it becomes the page’s name.";
  for (const key of ["shareImage", "orgLogo"] as const) if (values[key] && !isAddress(values[key])) errors[key] = "Start with / or https://.";
  for (const key of ["googleVerification", "bingVerification", "facebookVerification"] as const) {
    if (!values[key]) continue;
    values[key] = codeIn(values[key]);
    if (!/^[\w-]{10,120}$/.test(values[key])) errors[key] = "This doesn’t look like a verification code.";
  }
  if (values.ga4Id) {
    values.ga4Id = values.ga4Id.toUpperCase();
    if (!/^G-[A-Z0-9]{4,20}$/.test(values.ga4Id)) errors.ga4Id = "A GA4 ID looks like G-AB12CD34EF.";
  }
  if (values.twitterSite) values.twitterSite = `@${values.twitterSite.replace(/^(https?:\/\/)?((www\.)?(x|twitter)\.com\/)?@?/i, "")}`;
  if (values.orgEmail && !/^\S+@\S+\.\S+$/.test(values.orgEmail)) errors.orgEmail = "Enter a valid email address.";
  if (values.orgProfiles) {
    values.orgProfiles = lines(values.orgProfiles);
    if (values.orgProfiles.split("\n").some((line) => !/^https:\/\/\S+\.\S+/.test(line))) errors.orgProfiles = "Every line must be a full address starting with https://.";
  }
  if (/^\s*disallow:\s*\/\s*$/im.test(values.robotsTxt ?? "")) errors.robotsTxt = "“Disallow: /” blocks the whole site. To hide the site from Google, use the switch in Global settings.";
  if (Object.keys(errors).length > 0) return { errors, message: FIX };

  await connectDB();
  const set = Object.fromEntries(Object.entries(values).map(([key, value]) => [`value.${key}`, value]));
  await SeoRecordModel.updateOne({ key: "settings" }, { $set: set }, { upsert: true });
  refreshSite();
  return { ok: "Saved. The website is updated." };
}

/** Adds a redirect, or replaces the one already on that address. */
export async function saveRedirect(_: SeoFormState, formData: FormData): Promise<SeoFormState> {
  await requireUser(["editor"]);
  const values = { from: String(formData.get("from") ?? "").trim(), to: String(formData.get("to") ?? "").trim(), type: String(formData.get("type") ?? "301") };
  const from = cleanPath(values.from.replace(/^https?:\/\/[^/]+/i, "") || "/");
  const to = values.to.replace(new RegExp(`^${site.url}(?=/|$)`, "i"), "") || (values.to ? "/" : "");

  const errors: Record<string, string> = {};
  const [entries, store] = await Promise.all([listSeoPages(), getSeoStore()]);
  if (!values.from || !from.startsWith("/")) errors.from = "Enter the old address, starting with /.";
  else if (from === "/" || from === "/*" || /^\/(admin|api|_next)(\/|$)/.test(from)) errors.from = "This address can’t be redirected.";
  else if (entries.some((entry) => toPublic(entry.path, store.addresses) === from)) errors.from = "This page is live. To move it, change its address under Pages.";
  if (!isAddress(to)) errors.to = "Enter an address starting with / or https://.";
  // Follow the redirects from the new address: they must not lead back to the old one.
  const next = new Map(store.redirects.map((item) => [item.from, item.to]));
  next.set(from, to);
  for (let step = cleanPath(to), count = 0; to.startsWith("/") && next.has(step) && !errors.to; step = cleanPath(next.get(step) ?? ""), count++) {
    if (step === from || count > 20) errors.to = "This would send visitors round in a circle.";
  }
  if (Object.keys(errors).length > 0) return { errors, message: FIX, values };

  await connectDB();
  await RedirectModel.updateOne({ from }, { $set: { to, permanent: values.type !== "302" } }, { upsert: true });
  await NotFoundModel.deleteOne({ path: from });
  refreshSite();
  return { ok: `${from} now redirects to ${to}.` };
}

export async function deleteRedirect(formData: FormData) {
  await requireUser(["editor"]);
  await connectDB();
  await RedirectModel.deleteOne({ _id: String(formData.get("id") ?? "") });
  refreshSite();
}

/** Removes one address from the 404 log, or all of them. It comes back if someone opens it again. */
export async function clearNotFound(formData: FormData) {
  await requireUser(["editor"]);
  await connectDB();
  const path = String(formData.get("path") ?? "");
  await NotFoundModel.deleteMany(path ? { path } : {});
  revalidatePath("/admin/seo/technical");
}

/** Opens and checks every page (lib/server/seo-audit). */
export async function checkSite() {
  await requireUser(["editor"]);
  clearSeoStore();
  await runAudit();
  redirect("/admin/seo/");
}