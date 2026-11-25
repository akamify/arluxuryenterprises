"use client";

import { usePathname } from "next/navigation";
import CleanHeader from "./CleanHeader";
import CleanFooter from "./CleanFooter";
import { ComboStore } from "./ComboStore";

export default function PublicFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const hideAll =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/auth");

  if (hideAll) return <>{children}</>;
  return <ComboStore><div className="ar-site">
    <a className="ar-skip-link" href="#page-content">Skip to content</a>
    <CleanHeader />
    <div id="page-content" className="ar-page-content" tabIndex={-1}>{children}</div>
    <CleanFooter />
  </div></ComboStore>;
}
