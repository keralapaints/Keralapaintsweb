import { Header } from "@/components/site/Header";
import { PageSchema } from "@/components/site/PageSchema";
import { Preloader } from "@/components/site/Preloader";
import { StoryExperience } from "@/components/story/StoryExperience";
import { ProductWorld } from "@/components/products/ProductWorld";
import { site } from "@/data/site";
import { withSeo } from "@/lib/server/seo-store";

export const generateMetadata = () => withSeo("/", {
  title: { absolute: site.title },
  description: site.description,
  openGraph: { type: "website", title: site.title, description: site.shareDescription },
});

export default function Home() {
  return <><PageSchema path="/" /><Preloader /><Header /><StoryExperience /><ProductWorld /></>;
}