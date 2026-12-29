import { defaultRobots } from "@/data/seo";
import { absolute, getSeoStore } from "@/lib/server/seo-store";

export const dynamic = "force-dynamic";

/** robots.txt, as written in /admin/seo/technical (or the standard file), always with the sitemap's address. */
export async function GET() {
  const { robotsTxt } = (await getSeoStore()).settings;
  const text = robotsTxt.trim() || defaultRobots;
  const sitemap = /^sitemap:/im.test(text) ? "" : `\n\nSitemap: ${absolute("/sitemap.xml")}`;
  return new Response(`${text}${sitemap}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}