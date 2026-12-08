import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioView } from "@/components/views/StudioView";
import { getVisibility } from "@/lib/visibility";
import { pageShown } from "@/lib/visibility-schema";

export const metadata: Metadata = {
  title: "Studio",
  description: "EUTOPIA Studio: web apps, websites, AI products and brands, designed and built by the two founders in Kolkata.",
  alternates: { canonical: "/studio" },
};

export default async function StudioPage() {
  if (pageShown(await getVisibility(), "studio", false) === null) notFound();
  return <StudioView preview={false} />;
}
