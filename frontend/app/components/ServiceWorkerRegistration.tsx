"use client";
import { useEffect } from "react";
export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let timer = 0;
    const register = () => { timer = window.setTimeout(() => { navigator.serviceWorker.register("/sw.js").catch(() => undefined); }, 1500); };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
    return () => { window.clearTimeout(timer); window.removeEventListener("load", register); };
  }, []);
  return null;
}
