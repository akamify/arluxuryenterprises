"use client";

import { usePathname } from "next/navigation";
import Navbar from "../home/components/navbar";
import NavStrip from "./NavStrip";
import FloatingWhatsAppButton from "./FloatingWhatsAppButton";
import Footer from "./Footer";

export default function PublicFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  if (pathname === "/") return <>{children}</>;
  const hideAll =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/auth");

  const hideChrome =
    pathname.startsWith("/login") ||
    pathname.startsWith("/search") ||
    pathname.startsWith("/offline") ||
    pathname.startsWith("/order-success") ||
    pathname.startsWith("/order-failed");

  const showFooter =
    pathname === "/" ||
    pathname.startsWith("/home") ||
    pathname.startsWith("/product") ||
    pathname.startsWith("/wishlist");

  if (hideAll) return <>{children}</>;

  if (hideChrome) {
    return (
      <div className="min-h-screen bg-white">
        {children}
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen flex-col bg-white"
    >
      <NavStrip />
      <Navbar />
      <main className="flex-1">
        <div key={pathname} className="page-transition">
          {children}
        </div>
      </main>
      <div className="public-chrome">
        {showFooter && <Footer />}
        <FloatingWhatsAppButton />
      </div>
    </div>
  );
}
