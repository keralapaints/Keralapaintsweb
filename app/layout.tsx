import type { Metadata } from "next";
import { Cormorant_Garamond, Great_Vibes, Inter } from "next/font/google";
import { Analytics } from "@/components/site/Analytics";
import { site } from "@/data/site";
import { getSeoStore } from "@/lib/server/seo-store";
import "./globals.css";
import "lenis/dist/lenis.css";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-display", display: "swap" });
const body = Inter({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-body", display: "swap" });
// The hand-lettered sign-off of the family scene (page 16 of the brief).
const script = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-script", display: "swap" });

/** The defaults and verification codes from /admin/seo/settings. Each page adds its own with lib/server/seo-store withSeo. */
export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSeoStore();
  const other = Object.fromEntries(Object.entries({
    "facebook-domain-verification": settings.facebookVerification,
    "msvalidate.01": settings.bingVerification,
  }).filter(([, code]) => code));
  return {
    // Relative canonical and Open Graph links resolve against the live address.
    metadataBase: new URL(site.url),
    title: { default: site.title, template: settings.titleTemplate },
    description: settings.defaultDescription || site.description,
    // A page that does not say otherwise follows the "Open the site to Google" switch.
    robots: { index: settings.siteOpen, follow: true },
    verification: { google: settings.googleVerification || undefined, other },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { ga4Id } = (await getSeoStore()).settings;
  return <html lang="en-IN" className={`${display.variable} ${body.variable} ${script.variable}`}>
    <body suppressHydrationWarning>
      {children}
      {/* Visits on your own PC (npm run dev) are not counted. */}
      {ga4Id && process.env.NODE_ENV === "production" && <Analytics id={ga4Id} />}
    </body>
  </html>;
}
