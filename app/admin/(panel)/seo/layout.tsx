import { SeoTabs } from "@/components/admin/SeoTabs";
import { requireUser } from "@/lib/server/auth";

/** The SEO module: its heading and tabs above each section. */
export default async function SeoLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser(["editor"]);
  return <>
    <div className="ad-page-head"><div><p className="ad-eyebrow">Search engines</p><h1>SEO</h1></div></div>
    <SeoTabs isAdmin={user.role === "admin"} />
    {children}
  </>;
}