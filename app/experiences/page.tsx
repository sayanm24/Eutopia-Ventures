import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExperiencesView } from "@/components/views/ExperiencesView";
import { getVisibility } from "@/lib/visibility";
import { pageShown } from "@/lib/visibility-schema";

export const metadata: Metadata = {
  title: "EUTOPIA Experiences",
  description: "EUTOPIA Experiences: experiential entertainment & fandom commerce. In-theatre merch showcases, anime meetups and pre-order merch drops, in development.",
  alternates: { canonical: "/experiences" },
};

export default async function ExperiencesPage() {
  if (pageShown(await getVisibility(), "experiences", false) === null) notFound();
  return <ExperiencesView preview={false} />;
}
