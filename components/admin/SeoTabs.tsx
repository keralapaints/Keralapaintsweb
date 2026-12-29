"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { label: "Overview", href: "/admin/seo" },
  { label: "Pages", href: "/admin/seo/pages" },
  { label: "Technical", href: "/admin/seo/technical" },
  { label: "Schema", href: "/admin/seo/schema" },
  { label: "Global settings", href: "/admin/seo/settings", adminOnly: true },
];

/** The sections of the SEO module. */
export function SeoTabs({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname().replace(/\/$/, "");
  return <nav className="ad-tabs" aria-label="SEO">
    {TABS.filter((tab) => isAdmin || !tab.adminOnly).map((tab) => {
      const active = tab.href === "/admin/seo" ? pathname === tab.href : pathname.startsWith(tab.href);
      return <Link key={tab.href} href={tab.href} aria-current={active ? "page" : undefined}>{tab.label}</Link>;
    })}
  </nav>;
}