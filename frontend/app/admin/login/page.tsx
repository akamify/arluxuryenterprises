"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminApiError, adminApi } from "../lib/adminApi";
import type { AdminUser } from "../types/admin";

type LoginResponse = { status: true; admin: AdminUser };

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword,setShowPassword]=useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [redirect, setRedirect] = useState("/admin/dashboard");
  const router = useRouter();

  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("redirect");
    if (next && (next === "/admin" || next.startsWith("/admin/")) && !next.includes(String.fromCharCode(92)) && next !== "/admin/login") setRedirect(next);
    adminApi
      .get<LoginResponse>("/auth/me", { redirectOnUnauthorized: false })
      .then(() => router.replace("/admin/dashboard"))
      .catch(() => undefined);
  }, [router]);

  const login = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password || loading) return;
    setLoading(true);
    setMessage("");
    try {
      await adminApi.post<LoginResponse>(
        "/auth/login",
        { email: email.trim(), password },
        { redirectOnUnauthorized: false }
      );
      router.replace(redirect.startsWith("/admin") ? redirect : "/admin/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof AdminApiError ? error.message : "Unable to sign in");
    } finally {
      setLoading(false);
    }
  };

  return <main className="ar-admin-auth"><div className="ar-admin-auth-wrap">
    <section className="ar-admin-auth-story"><Link href="/" className="ar-admin-brand"><img src="/images/ar-clean-logo-96.webp" width={43} height={47} alt="" /><span>AR CLEAN<small>Administration</small></span></Link><div><h2>Good care.<br />Great everyday business.</h2><p>Your workspace for combo products, customer orders and a store that runs a little more simply.</p></div><small>A R LUXURY ENTERPRISES</small></section>
    <form className="ar-admin-auth-form" onSubmit={login}><span className="ar-admin-auth-eyebrow">WELCOME TO YOUR WORKSPACE</span><h1>Admin sign in</h1><p>Use your assigned account to manage your store.</p>
      <label>Email or username<input type="text" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required /></label>
      <label>Password<input type={showPassword?"text":"password"} autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required /></label>
      <label className="ar-admin-auth-show"><input type="checkbox" checked={showPassword} onChange={e=>setShowPassword(e.target.checked)}/>Show password</label>
      {message && <div role="alert" className="ar-admin-auth-message">{message}</div>}
      <button className="ar-admin-auth-submit" type="submit" disabled={loading}>{loading ? "Signing in..." : "Sign in to workspace"}</button>
      <Link href="/" className="ar-admin-auth-home"><ArrowLeft size={14} /> Back to website</Link>
    </form>
  </div></main>;
}
