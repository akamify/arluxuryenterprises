"use client";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
export default function AdminError({ reset }: { error: Error; reset: () => void }) {
 return <div className="ar-admin-panel p-8 text-center"><TriangleAlert size={30} className="mx-auto text-amber-600"/><h2 className="mt-4 text-xl font-semibold">This page could not be opened</h2><p className="ar-admin-muted mt-2">Try loading it again. Your saved store data is still available.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><button className="ar-admin-btn" onClick={reset}>Try again</button><Link className="ar-admin-btn secondary" href="/admin/dashboard">Go to dashboard</Link></div></div>;
}
