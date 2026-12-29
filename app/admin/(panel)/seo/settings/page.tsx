import type { Metadata } from "next";
import { SeoSettingsForm } from "@/components/admin/SeoSettingsForm";
import { requireUser } from "@/lib/server/auth";
import { getSeoStore } from "@/lib/server/seo-store";

export const metadata: Metadata = { title: "Global SEO settings" };

export default async function GlobalSeoSettings() {
  await requireUser([]);
  return <SeoSettingsForm group="settings" initial={(await getSeoStore()).settings} />;
}