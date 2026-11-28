"use client";
import { usePathname } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { adminApi } from "../lib/adminApi";
import type { AdminUser } from "../types/admin";
import { AdminContext } from "./AdminContext";
import AdminSidebar from "./AdminSidebar";
import AdminNetworkProgress from "./AdminNetworkProgress";
import AdminTopbar from "./AdminTopbar";

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === "/admin/login";
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  async function load() {
    setError("");
    try { const response = await adminApi.get<{ admin: AdminUser }>("/auth/me"); setAdmin(response.admin); }
    catch (error) { setError(error instanceof Error ? error.message : "Unable to load the workspace."); }
  }
  useEffect(() => { if (!isLogin) void load(); }, [isLogin]);
  if (isLogin) return children;
  if (!admin) return <div className="ar-admin-loading"><div className="ar-admin-loading-card"><img src="/images/ar-clean-logo-96.webp" width={52} height={52} alt="AR CLEAN" /><h1>{error ? "Workspace unavailable" : "Opening your workspace"}</h1><p>{error || "Checking your administrator session…"}</p>{error && <button onClick={() => void load()}>Try Again</button>}</div></div>;
  return <AdminContext.Provider value={admin}><div className="ar-admin-app"><a className="ar-admin-skip" href="#admin-main">Skip to main content</a>
    <AdminSidebar role={admin.role} open={open} onClose={() => setOpen(false)} />
    <div className="ar-admin-workspace"><AdminNetworkProgress /><AdminTopbar admin={admin} menuOpen={open} onMenu={() => setOpen(true)} />
      <main tabIndex={-1} id="admin-main" className="ar-admin-main">{children}</main>
      <footer className="ar-admin-bottom"><span>AR CLEAN · Administration</span><span>Made for a simpler everyday.</span></footer>
    </div>
  </div></AdminContext.Provider>;
}
