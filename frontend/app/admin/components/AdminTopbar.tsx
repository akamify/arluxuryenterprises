"use client";
import Link from "next/link";
import { ArrowUpRight, LogOut, Menu } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { adminApi } from "../lib/adminApi";
import type { AdminUser } from "../types/admin";
export default function AdminTopbar({ admin, onMenu, menuOpen = false }: { admin: AdminUser; onMenu: () => void; menuOpen?: boolean }) {
  const path = usePathname().split("/")[2] || "dashboard", router = useRouter();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const title = path.split("-").map(word => word[0]?.toUpperCase() + word.slice(1)).join(" ");
  async function logout() { setBusy(true); try { await adminApi.post("/auth/logout"); router.replace("/admin/login"); router.refresh(); } catch { setError("Sign out failed. Please try again."); setBusy(false); } }
  return <header className="ar-admin-topbar"><div className="ar-admin-breadcrumb"><button className="ar-admin-mobile-toggle" aria-label="Open administration navigation" aria-expanded={menuOpen} aria-controls="admin-navigation-drawer" onClick={onMenu}><Menu size={21} /></button><span>Workspace <i>/</i> <strong>{title}</strong></span></div><div className="ar-admin-topbar-actions"><Link href="/" className="ar-admin-view-site" target="_blank" rel="noopener noreferrer">View website <ArrowUpRight size={16} /></Link><Link href="/admin/change-password" className="ar-admin-account"><span>{(admin.name || admin.email || "A")[0].toUpperCase()}</span><div>{admin.name || "Administrator"}<small>{admin.role.replaceAll("_", " ").toLowerCase()}</small></div></Link><button className="ar-admin-signout" aria-label="Sign out" disabled={busy} onClick={() => void logout()}><LogOut size={18} /></button></div>{error && <p role="alert" className="ar-admin-topbar-error">{error}</p>}</header>;
}
