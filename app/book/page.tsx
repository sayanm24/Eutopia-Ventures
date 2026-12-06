import type { Metadata } from "next";
import { Suspense } from "react";
import { BookPage } from "./BookPage";

export const metadata: Metadata = {
  title: "Book a call",
  description: "Book a free 30-minute call with the founders of EUTOPIA VENTURES.",
};

export default function Page() {
  // useSearchParams reads the request, so it renders behind a Suspense boundary.
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <BookPage />
    </Suspense>
  );
}
