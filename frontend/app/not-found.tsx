"use client";

import Link from "next/link";
import { ArrowLeft, Home, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLayoutEffect } from "react";

export default function NotFound() {
    const router = useRouter();

    useLayoutEffect(() => {
        document.documentElement.classList.add("not-found-page");
        return () => document.documentElement.classList.remove("not-found-page");
    }, []);

    return (
        <main className="flex min-h-[calc(100vh-2rem)] items-center justify-center bg-[#f0f6ff] px-4 py-12 text-[#0b234b] sm:px-6">
            <section className="w-full max-w-2xl rounded-3xl border border-[#dce5f0] bg-white p-8 text-center shadow-[0_24px_80px_rgba(23,63,50,0.1)] sm:p-12">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#0b234b] text-2xl font-bold text-[#ffcc00]">
                    404
                </div>
                <h1 className="mt-3 text-3xl font-bold tracking-tight uppercase sm:text-4xl">Page not found</h1>
                <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-[var(--muted)]">
                    This page may no longer be available.
                </p>
                <button type="button" onClick={() => router.back()} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0b234b] hover:underline">
                    <ArrowLeft className="h-4 w-4" />
                    Go back
                </button>
            </section>
        </main>
    );
}
