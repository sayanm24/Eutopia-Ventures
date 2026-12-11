import Image from "next/image";
import type { ReactNode } from "react";
import backdrop from "@/public/media/bg/studio-night.jpg";
import { PaneGlass } from "./PaneGlass";

/**
 * The site's "main screen": the studio photo fixed behind everything, and the page content on one
 * big matte-black glass pane beside the sidebar (blur and gloss in app/globals.css: .screen).
 */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <>
      <div aria-hidden className="screen-backdrop">
        <Image src={backdrop} alt="" fill priority sizes="100vw" placeholder="blur" quality={70} className="object-cover object-[50%_42%]" />
      </div>
      <div className="beside-rail screen-wrap">
        <div className="screen">
          <PaneGlass />
          {children}
        </div>
      </div>
    </>
  );
}
