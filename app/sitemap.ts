import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { getVisibility } from "@/lib/visibility";
import { pageShown } from "@/lib/visibility-schema";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const v = await getVisibility();
  return [
    { url: site.url, changeFrequency: "monthly", priority: 1 },
    ...(pageShown(v, "studio", false) ? [{ url: `${site.url}/studio`, changeFrequency: "monthly" as const, priority: 0.8 }] : []),
    ...(pageShown(v, "experiences", false) ? [{ url: `${site.url}/experiences`, changeFrequency: "monthly" as const, priority: 0.8 }] : []),
    { url: `${site.url}/book`, changeFrequency: "yearly", priority: 0.6 },
  ];
}
