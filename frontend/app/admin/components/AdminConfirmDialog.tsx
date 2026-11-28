"use client";
import { TriangleAlert } from "lucide-react";
import AdminModal from "./AdminModal";
type Props = { open: boolean; title: string; description: string; confirmLabel?: string; busy?: boolean; onConfirm: () => void; onClose: () => void };
export default function AdminConfirmDialog({ open, title, description, confirmLabel = "Confirm", busy = false, onConfirm, onClose }: Props) {
  if (!open) return null;
  return <AdminModal label={title} onClose={onClose} busy={busy}><section className="ar-admin-dialog-card"><span className="ar-admin-danger-icon"><TriangleAlert size={24} /></span><h2>{title}</h2><p>{description}</p><footer><button autoFocus className="ar-admin-btn secondary" disabled={busy} onClick={onClose}>Cancel</button><button className="ar-admin-btn danger" disabled={busy} onClick={onConfirm}>{busy ? "Working…" : confirmLabel}</button></footer></section></AdminModal>;
}
