"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function AdminModal({ children, label, onClose, busy = false, className = "grid place-items-center bg-slate-950/50 p-4" }: {
  children: ReactNode; label: string; onClose: () => void; busy?: boolean; className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.body.style.overflow;
    const focused = document.activeElement as HTMLElement | null;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    dialog?.querySelector<HTMLElement>("[autofocus], input:not([type=hidden]), textarea, select")?.focus();
    return () => { dialog?.close(); document.body.style.overflow = previous; focused?.focus(); };
  }, []);
  return <dialog ref={ref} aria-label={label} aria-busy={busy} className={`ar-admin-modal ${className}`} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }} onClick={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>{children}</dialog>;
}
