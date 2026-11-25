"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import Link from "next/link";

export default function OfflinePage() {
    return (
        <main className="flex min-h-[calc(100vh-2rem)] items-center justify-center bg-[#f0f6ff] px-4 py-12 text-[#0b234b] sm:px-6">
            <section className="w-full max-w-2xl rounded-3xl border border-[#dce5f0] bg-white p-8 text-center shadow-[0_24px_80px_rgba(23,63,50,0.1)] sm:p-12">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#f0f6ff] text-[#8a6b22]">
                    <WifiOff className="h-9 w-9" />
                </div>
                <h1 className="mt-3 text-3xl font-bold tracking-tight uppercase sm:text-4xl">You are offline</h1>
                <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-[var(--muted)]">
                    Check your internet connection and try again. Your saved details will remain safe.
                </p>
                <div className="mt-8 grid gap-3 sm:flex sm:justify-center">
                    <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">
                        <RefreshCw className="h-4 w-4" />
                        Try again
                    </button>
                </div>
            </section>
        </main>
    );
}
