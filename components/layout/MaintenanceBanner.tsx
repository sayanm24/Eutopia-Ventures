"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Shown to signed-in admins browsing the public site while maintenance mode is on. The proxy sets `eu_maint`. */
export function MaintenanceBanner() {
  const path = usePathname();
  const [on, setOn] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setOn(/(?:^|;\s*)eu_maint=1/.test(document.cookie)), 0);
    return () => clearTimeout(t);
  }, [path]);

  if (!on || path.startsWith("/admin") || path === "/maintenance") return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-4 z-[80] flex justify-center px-4">
      <p className="bg-foil rounded-full px-5 py-2.5 text-sm font-medium text-ink shadow-2xl">
        Maintenance mode is on. Visitors see the maintenance page.{" "}
        <a href="/admin/settings" className="underline">
          Manage
        </a>
      </p>
    </div>
  );
}
