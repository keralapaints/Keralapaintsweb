"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";

/** Google Analytics 4 on every page except the admin. The ID is set in /admin/seo/settings. */
export function Analytics({ id }: { id: string }) {
  if (usePathname().startsWith("/admin")) return null;
  return <>
    <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
    <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","${id}");`}</Script>
  </>;
}