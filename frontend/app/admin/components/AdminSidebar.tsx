"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Activity, BriefcaseBusiness, ArrowUpRight, BarChart3, Boxes, CircleDollarSign, CircleHelp, Contact, FileText, Gauge, Package, Settings, ShieldCheck, ShoppingBag, Star, TicketPercent, Truck, Users, X } from "lucide-react";
import type { AdminRole } from "../types/admin";
const catalog: AdminRole[] = ["SUPER_ADMIN", "MANAGER", "CONTENT"];
const commerce: AdminRole[] = ["SUPER_ADMIN", "MANAGER", "SUPPORT"];
const groups = [
  { label: "OVERVIEW", items: [{ label: "Dashboard", href: "/admin/dashboard", Icon: Gauge }, { label: "Reports & Analytics", href: "/admin/analytics", Icon: BarChart3 }] },
  { label: "STORE MANAGEMENT", items: [{ label: "Combo Products", href: "/admin/products", Icon: ShoppingBag, roles: catalog }, { label: "Inventory", href: "/admin/inventory", Icon: Boxes, roles: catalog }, { label: "Orders", href: "/admin/orders", Icon: Package, roles: commerce }, { label: "Invoices", href: "/admin/invoices", Icon: FileText, roles: commerce }, { label: "Promo Codes", href: "/admin/coupons", Icon: TicketPercent, roles: ["SUPER_ADMIN", "MANAGER"] }] },
  { label: "CUSTOMER CARE", items: [{ label: "Customers", href: "/admin/customers", Icon: Contact, roles: commerce }, { label: "Reviews", href: "/admin/reviews", Icon: Star }, { label: "FAQs", href: "/admin/faqs", Icon: CircleHelp, roles: catalog }, { label: "Shipping", href: "/admin/shipping", Icon: Truck, roles: commerce }, { label: "Payments", href: "/admin/payments", Icon: CircleDollarSign, roles: commerce }] },
  { label: "WORKSPACE", items: [{ label: "Hiring Applications", href: "/admin/hiring", Icon: BriefcaseBusiness, roles: ["SUPER_ADMIN", "MANAGER"] }, { label: "Store Settings", href: "/admin/settings", Icon: Settings, roles: ["SUPER_ADMIN"] }, { label: "Team & Access", href: "/admin/users", Icon: Users, roles: ["SUPER_ADMIN"] }, { label: "Activity Logs", href: "/admin/audit-logs", Icon: Activity, roles: ["SUPER_ADMIN"] }, { label: "Change Password", href: "/admin/change-password", Icon: ShieldCheck }] },
];
type Props = { open: boolean; onClose: () => void; role: AdminRole };
export default function AdminSidebar({ open, onClose, role }: Props) {
  const pathname = usePathname(), dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) { dialog.current?.close(); return; }
    dialog.current?.showModal(); const previous = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);
  useEffect(() => { const media = matchMedia("(min-width: 1025px)"); const resize = () => { if (media.matches) onClose(); }; media.addEventListener("change", resize); return () => media.removeEventListener("change", resize); }, [onClose]);
  const content = <>
    <div className="ar-admin-brand-row"><Link href="/admin/dashboard" className="ar-admin-brand" onClick={onClose}><img src="/images/ar-clean-logo-96.webp" width={43} height={47} alt="" /><span>AR CLEAN<small>Administration</small></span></Link><button className="ar-admin-close" aria-label="Close administration navigation" onClick={onClose}><X size={20} /></button></div>
    <nav className="ar-admin-navigation" aria-label="Administration">{groups.map(group => {
      const visible = group.items.filter(item => !("roles" in item) || !item.roles || item.roles.includes(role));
      return visible.length ? <div key={group.label}><span className="ar-admin-nav-caption">{group.label}</span>{visible.map(({ href, label, Icon }) => <Link key={href} href={href} onClick={onClose} aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}><Icon size={18} strokeWidth={1.65} /><span>{label}</span></Link>)}</div> : null;
    })}</nav>
    <Link className="ar-admin-sidebar-visit" href="/" target="_blank" rel="noopener noreferrer">View storefront <ArrowUpRight size={17} aria-hidden="true" /></Link>
  </>;
  return <><aside className="ar-admin-sidebar">{content}</aside><dialog id="admin-navigation-drawer" ref={dialog} className="ar-admin-drawer" aria-label="Administration navigation" onClose={onClose} onClick={event => { const r = event.currentTarget.getBoundingClientRect(); if (event.target === event.currentTarget && event.clientX > r.right) onClose(); }}>{content}</dialog></>;
}
