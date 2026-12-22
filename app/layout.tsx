import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/content/site";
import { BookingProvider } from "@/components/booking/BookingContext";
import { BookingModal } from "@/components/booking/BookingModal";
import { MaintenanceBanner } from "@/components/layout/MaintenanceBanner";
import "./globals.css";

// Display headings. NOTE: Fontfabric TRIAL build: fine for local preview only;
// buy a web licence and swap these files before going live.
const nexaSerif = localFont({
  src: [
    { path: "./fonts/NexaSerif-Variable.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/NexaSerif-VariableItalic.woff2", weight: "100 900", style: "italic" },
  ],
  variable: "--font-nexa-serif",
  display: "swap",
});

const satoshi = localFont({
  src: "./fonts/Satoshi-Variable.woff2",
  variable: "--font-satoshi",
  weight: "300 900",
  display: "swap",
});

const jetbrains = localFont({
  src: "./fonts/JetBrainsMono-Variable.woff2",
  variable: "--font-jetbrains",
  weight: "100 800",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — Founder-led venture studio, Kolkata`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  openGraph: {
    title: site.name,
    description: site.description,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0d0d0e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning // the loading screen sets data-intro here before React loads
      className={`${nexaSerif.variable} ${satoshi.variable} ${jetbrains.variable} antialiased`}
    >
      <body className="min-h-dvh overflow-x-clip">
        <BookingProvider>
          {children}
          <BookingModal />
          <MaintenanceBanner />
        </BookingProvider>
      </body>
    </html>
  );
}
