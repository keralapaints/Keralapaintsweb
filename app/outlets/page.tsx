import { PageSchema } from "@/components/site/PageSchema";
import { Header } from "@/components/site/Header";
import { OutletsPage } from "@/components/outlets/OutletsPage";
import { outletsCopy } from "@/data/outlets";
import { site } from "@/data/site";
import { OUTLETS_PATH, outletsSchema } from "@/lib/outlets/outlets";
import { withSeo } from "@/lib/server/seo-store";
import { getPublicOutlets } from "@/lib/server/outlets-repo";

export const generateMetadata = () => withSeo(OUTLETS_PATH, {
  title: { absolute: outletsCopy.seoTitle },
  description: outletsCopy.seoDescription,
  keywords: [...outletsCopy.keywords],
  alternates: { canonical: OUTLETS_PATH },
  openGraph: { title: outletsCopy.seoTitle, description: outletsCopy.seoDescription, url: OUTLETS_PATH, siteName: site.name, type: "website", locale: "en_IN" },
});

/**
 * Built as static HTML from the outlets in MongoDB. Saving an outlet in /admin rebuilds this page in the background
 * (revalidatePath in app/admin/(panel)/outlets/actions.ts), so changes show within seconds.
 */
export default async function OutletsRoute() {
  const outlets = await getPublicOutlets();
  return <>
    <PageSchema path={OUTLETS_PATH} data={outletsSchema(outlets)} />
    <Header home="/" skip={{ href: "#main-content", label: site.skipToContent }} />
    <OutletsPage outlets={outlets} />
  </>;
}