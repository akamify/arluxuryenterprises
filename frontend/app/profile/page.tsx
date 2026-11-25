"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactElement } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  FiMapPin,
  FiSettings,
  FiShoppingBag,
  FiUser,
} from "react-icons/fi";
import ProfileForm from "./components/ProfileForm";
import OrdersSection from "./components/OrdersSection";
import AddressesSection from "./components/AddressesSection";
import SettingsSection from "./components/SettingsSection";
import { getUserEmail, getUserToken, logoutExpiredUser } from "../utils/auth";

type SectionKey = "profile" | "orders" | "addresses" | "settings";

const sections: {
  key: SectionKey;
  label: string;
  shortLabel: string;
  description: string;
  icon: ReactElement;
}[] = [
    {
      key: "profile",
      label: "Profile",
      shortLabel: "Profile",
      description: "Manage your personal details.",
      icon: <FiUser />,
    },
    {
      key: "orders",
      label: "Orders",
      shortLabel: "Orders",
      description: "Track purchases and order history.",
      icon: <FiShoppingBag />,
    },
    {
      key: "addresses",
      label: "Addresses",
      shortLabel: "Address",
      description: "Manage delivery addresses.",
      icon: <FiMapPin />,
    },
    {
      key: "settings",
      label: "Settings",
      shortLabel: "Settings",
      description: "Control account preferences.",
      icon: <FiSettings />,
    },
  ];

function ProfilePageSkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 pb-36 md:px-6 md:py-10">
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:hidden">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 shrink-0 animate-pulse rounded-xl bg-slate-200" />
          <div className="min-w-0 flex-1">
            <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-5 w-28 animate-pulse rounded bg-slate-100" />
            <div className="mt-2 h-3 w-44 max-w-full animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[280px_minmax(0,1fr)] md:items-start">
        <aside className="profile-sidebar hidden md:block md:self-start">
          <div className="profile-sidebar-card overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-900 bg-slate-950 p-5">
              <div className="flex items-center gap-3.5">
                <div className="h-12 w-12 shrink-0 animate-pulse rounded-xl bg-white/20" />
                <div className="min-w-0 flex-1">
                  <div className="h-3 w-16 animate-pulse rounded bg-white/25" />
                  <div className="mt-2 h-4 w-36 animate-pulse rounded bg-white/40" />
                </div>
              </div>
            </div>

            <div className="grid gap-1.5 p-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-3 rounded-xl border border-slate-100 px-3 py-3"
                >
                  <div className="h-10 w-10 animate-pulse rounded-lg bg-slate-100" />
                  <div className="min-w-0">
                    <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                    <div className="mt-2 h-3 w-36 animate-pulse rounded bg-slate-50" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <section className="min-h-[520px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="hidden border-b border-slate-100 bg-white px-6 py-5 md:block">
            <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
            <div className="mt-3 h-7 w-36 animate-pulse rounded bg-slate-100" />
            <div className="mt-3 h-4 w-72 max-w-full animate-pulse rounded bg-slate-100" />
          </div>

          <div className="p-4 md:p-6">
            <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="h-16 w-16 shrink-0 animate-pulse rounded-full bg-slate-200" />
              <div className="min-w-0 flex-1">
                <div className="h-5 w-44 animate-pulse rounded bg-slate-200" />
                <div className="mt-2 h-4 w-56 max-w-full animate-pulse rounded bg-slate-100" />
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
                <div className="h-11 animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
              </div>
              <div className="grid gap-2">
                <div className="h-3 w-16 animate-pulse rounded bg-slate-100" />
                <div className="h-11 animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="h-16 animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
              <div className="h-16 animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
              <div className="h-16 animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <div className="h-10 w-32 animate-pulse rounded-xl bg-slate-950/20" />
              <div className="h-10 w-24 animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
            </div>
          </div>
        </section>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 px-3 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_rgba(15,23,42,0.06)] backdrop-blur md:hidden">
        <div className="mx-auto grid w-full max-w-md grid-cols-4 gap-1.5 py-2.5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl bg-slate-50 px-1"
            >
              <div className="h-5 w-5 animate-pulse rounded bg-slate-200" />
              <div className="h-2.5 w-10 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </nav>
    </main>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const pathname = usePathname();

  const [active, setActive] = useState<SectionKey>("profile");
  const [userEmail, setUserEmail] = useState("");
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const next = pathname || "/profile";
    const maxAttempts = 15;
    let attempts = 0;

    const tryAuth = () => {
      const token = getUserToken();
      if (!token) return false;
      const email = getUserEmail();
      if (email) setUserEmail(email);
      setAuthReady(true);
      return true;
    };

    if (tryAuth()) return;

    const intervalId = window.setInterval(() => {
      attempts += 1;
      if (tryAuth()) {
        window.clearInterval(intervalId);
        return;
      }
      if (attempts >= maxAttempts) {
        window.clearInterval(intervalId);
        router.replace(`/login?next=${encodeURIComponent(next)}`);
      }
    }, 100);

    const handleAuth = () => {
      if (tryAuth()) {
        window.clearInterval(intervalId);
        return;
      }
      logoutExpiredUser(next);
    };

    window.addEventListener("auth:changed", handleAuth as EventListener);
    window.addEventListener("auth:updated", handleAuth as EventListener);
    window.addEventListener("storage", handleAuth as EventListener);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("auth:changed", handleAuth as EventListener);
      window.removeEventListener("auth:updated", handleAuth as EventListener);
      window.removeEventListener("storage", handleAuth as EventListener);
    };
  }, [pathname, router]);

  const activeSection = useMemo(() => {
    return sections.find((section) => section.key === active) || sections[0];
  }, [active]);

  const userInitial = useMemo(() => {
    const source = userEmail || "User";
    return source.slice(0, 1).toUpperCase();
  }, [userEmail]);

  if (!authReady) {
    return <ProfilePageSkeleton />;
  }

  return (
    <>
      <main className="profile-page-main mx-auto max-w-6xl px-4 py-8 pb-36 text-slate-950 md:px-6 md:py-10">
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:hidden">
          <div className="flex items-center gap-3.5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-slate-950 text-base font-black text-white shadow-md">
              {userInitial}
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                My Account
              </p>
              <h1 className="truncate text-lg font-extrabold tracking-tight text-slate-950">
                {activeSection.label}
              </h1>
              <p className="truncate text-xs font-medium text-slate-500">
                {activeSection.description}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-[280px_minmax(0,1fr)] md:items-start">
          <aside className="profile-sidebar hidden md:block md:self-start">
            <div className="profile-sidebar-card overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-900 bg-slate-950 p-5 text-white">
                <div className="flex items-center gap-3.5">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white text-base font-black text-slate-950 shadow">
                    {userInitial}
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                      Welcome Back
                    </p>
                    <p className="mt-0.5 truncate text-sm font-bold text-white">
                      {userEmail || "Customer"}
                    </p>
                  </div>
                </div>
              </div>

              <nav
                data-lenis-prevent
                className="profile-sidebar-nav grid gap-1.5 overflow-y-auto p-3 scrollbar-hide"
              >
                {sections.map((section) => {
                  const selected = active === section.key;

                  return (
                    <button
                      key={section.key}
                      type="button"
                      className={`group grid w-full grid-cols-[40px_minmax(0,1fr)] items-center gap-3 rounded-xl border px-3 py-3 text-left transition-all duration-200 ${selected
                        ? "border-slate-950 bg-slate-950 text-white shadow-md shadow-slate-950/10"
                        : "border-transparent bg-white text-slate-700 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-950"
                        }`}
                      onClick={() => setActive(section.key)}
                    >
                      <span
                        className={`grid h-10 w-10 place-items-center rounded-lg text-lg transition-colors ${selected
                          ? "bg-white text-slate-950"
                          : "bg-slate-100 text-slate-600 group-hover:bg-slate-950 group-hover:text-white"
                          }`}
                      >
                        {section.icon}
                      </span>

                      <span className="min-w-0">
                        <span
                          className={`block truncate text-sm font-bold tracking-tight ${selected ? "text-white" : "text-slate-900"
                            }`}
                        >
                          {section.label}
                        </span>
                        <span
                          className={`mt-0.5 block truncate text-xs font-medium ${selected ? "text-white/70" : "text-slate-500"
                            }`}
                        >
                          {section.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          <section className="min-h-[520px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="hidden border-b border-slate-100 bg-white px-6 py-5 md:block">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                My Account
              </p>

              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">
                {activeSection.label}
              </h1>

              <p className="mt-1 text-sm font-medium text-slate-500">
                {activeSection.description}
              </p>
            </div>

            <div key={active} className="profile-switch p-4 md:p-6">
              {active === "profile" && <ProfileForm email={userEmail} />}
              {active === "orders" && <OrdersSection email={userEmail} />}
              {active === "addresses" && (
                <AddressesSection email={userEmail} />
              )}
              {active === "settings" && <SettingsSection email={userEmail} />}
            </div>
          </section>
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 px-3 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_rgba(15,23,42,0.06)] backdrop-blur md:hidden">
        <div className="mx-auto grid w-full max-w-md grid-cols-4 gap-1.5 py-2.5">
          {sections.map((section) => {
            const selected = active === section.key;

            return (
              <button
                key={section.key}
                type="button"
                onClick={() => setActive(section.key)}
                aria-label={section.label}
                aria-current={selected ? "page" : undefined}
                className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl px-1 transition-all active:scale-95 ${selected
                  ? "bg-slate-950 text-white shadow-md shadow-slate-950/15"
                  : "bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                  }`}
              >
                <span className="text-xl">{section.icon}</span>
                <span className="max-w-full truncate text-[10px] font-bold tracking-tight">
                  {section.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <style jsx>{`
        .profile-switch {
          animation: profileSwitch 320ms cubic-bezier(0.16, 1, 0.3, 1) both;
          will-change: transform, opacity;
        }

        @keyframes profileSwitch {
          from {
            opacity: 0;
            transform: translateY(6px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 767px) {
          .profile-page-main {
            padding-bottom: max(9rem, calc(env(safe-area-inset-bottom) + 120px));
          }
        }

        @media (min-width: 768px) {
          .profile-sidebar {
            position: sticky;
            top: calc(var(--nav-shell-top, 0px) + 96px);
            align-self: start;
            height: calc(100dvh - var(--nav-shell-top, 0px) - 116px);
          }

          .profile-sidebar-card {
            display: flex;
            max-height: 100%;
            flex-direction: column;
          }

          .profile-sidebar-nav {
            max-height: calc(100dvh - var(--nav-shell-top, 0px) - 230px);
            overscroll-behavior: contain;
          }
        }
      `}</style>
    </>
  );
}