"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { adminNetwork } from "../lib/adminNetwork";
export default function AdminNetworkProgress() {
  const active = useSyncExternalStore(adminNetwork.subscribe, adminNetwork.getSnapshot, adminNetwork.getServerSnapshot) > 0;
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setVisible(true), 180);
    return () => { clearTimeout(timer); setVisible(false); };
  }, [active]);
  return active && visible ? <div className="ar-admin-network-progress" role="status" aria-label="Updating workspace"><span /></div> : null;
}
