"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  Home as HomeIcon,
  Sparkles,
  Star,
  HelpCircle,
  User,
  Headphones,
  LogIn,
  LogOut,
  ChevronRight,
  ShieldCheck,
  Package,
} from "lucide-react";
import {
  defaultPublicSettings,
  buildWhatsAppUrl,
  fetchPublicSettings,
} from "../../utils/public-settings";
import { IconSupport } from "./navbar-icons";
import { FaWhatsapp } from "react-icons/fa6";
import { optimizeCloudinaryUrl } from "../../utils/mediaUrl";
import { getUserEmail, getUserToken, clearUserAuth } from "../../utils/auth";

const FALLBACK_LOGO = "/logo-small.png";

export default function HomeNavbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [siteName, setSiteName] = useState(defaultPublicSettings.storeName);
  const [logoSrc, setLogoSrc] = useState(
    defaultPublicSettings.seo?.logoUrl || FALLBACK_LOGO
  );
  const [bulkBuyHref, setBulkBuyHref] = useState(
    buildWhatsAppUrl(defaultPublicSettings.supportPhone)
  );
  const [scrolled, setScrolled] = useState(false);
  const [navStripVisible, setNavStripVisible] = useState(false);
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string>("");

  /* Check Auth state */
  const checkAuth = () => {
    const email = getUserEmail();
    const token = getUserToken();
    if (email && token) {
      setUserEmail(email);
    } else {
      setUserEmail("");
    }
  };

  useEffect(() => {
    checkAuth();
    window.addEventListener("auth:changed", checkAuth);
    return () => window.removeEventListener("auth:changed", checkAuth);
  }, []);

  useEffect(() => {
    const handleNavStripVisibility = (event: Event) => {
      const visible = (event as CustomEvent<{ visible?: boolean }>).detail?.visible;
      setNavStripVisible(Boolean(visible));
    };

    window.addEventListener("navstrip:visibility", handleNavStripVisibility);
    return () => window.removeEventListener("navstrip:visibility", handleNavStripVisibility);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    fetchPublicSettings()
      .then((settings) => {
        setSiteName(settings.storeName || defaultPublicSettings.storeName);
        setLogoSrc(settings.seo?.logoUrl || FALLBACK_LOGO);
        setBulkBuyHref(buildWhatsAppUrl(settings.supportPhone));
      })
      .catch(() => undefined);
  }, []);

  // Close mobile menu on pathname change
  useEffect(() => {
    setMobileMenuOpen(false);
    checkAuth();
  }, [pathname]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const handleLogoError = () => {
    if (logoSrc !== FALLBACK_LOGO) setLogoSrc(FALLBACK_LOGO);
  };

  const handleLogout = () => {
    clearUserAuth();
    setUserEmail("");
    setMobileMenuOpen(false);
    window.dispatchEvent(new Event("auth:changed"));
    router.push("/login");
  };

  const profileHref = userEmail ? "/profile" : "/login";

  const navItems = [
    { name: "Home", href: "/", icon: HomeIcon },
    { name: "Product", href: "/#product", icon: Sparkles },
    { name: "Reviews", href: "/#reviews", icon: Star },
    { name: "FAQ", href: "/#faq", icon: HelpCircle }
  ];

  return (
    <>
      <header
        className={`sticky ${
          navStripVisible ? "top-8" : "top-0"
        } z-40 transition-all duration-500 ease-in-out ${
          scrolled
            ? "border-b border-[#b6b7b1]/20 bg-[#fcfcf4]/80 backdrop-blur-lg shadow-sm h-[64px]"
            : "border-b border-transparent bg-[#fcfcf4] h-[64px]"
        }`}
      >
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">

          {/* Logo & Brand Name */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Link
              href="/"
              className="group flex min-w-0 items-center gap-3 rounded-full focus:outline-none"
              aria-label={`${siteName} home`}
            >
              <span className="relative flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm border border-gray-100 transition-transform duration-300 group-hover:rotate-[-5deg]">
                <img
                  src={optimizeCloudinaryUrl(logoSrc, { width: 96 })}
                  alt={siteName}
                  width={44}
                  height={44}
                  className="h-full w-full object-contain"
                  onError={handleLogoError}
                />
              </span>
              <span className="nav-brand-text block max-w-[160px] sm:max-w-[260px] truncate text-xl sm:text-2xl font-extrabold tracking-tighter text-[#37363a] transition-colors group-hover:text-[#1d7d73]">
                {siteName}
              </span>
            </Link>
          </motion.div>

          {/* Center Navigation Links (Desktop) */}
          <nav className="hidden items-center gap-1 rounded-full border border-[#b6b7b1]/20 bg-white/50 p-1 md:flex relative">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onMouseEnter={() => setHoveredPath(item.href)}
                  onMouseLeave={() => setHoveredPath(null)}
                  className={`relative rounded-full px-5 py-2.5 text-sm font-semibold transition-colors duration-300 ${
                    isActive ? "text-[#0d5a4b]" : hoveredPath === item.href ? "text-[#1d7d73]" : "text-[#5f5d62]"
                  }`}
                >
                  <motion.span
                    animate={{ y: hoveredPath === item.href && !isActive ? -2 : 0 }}
                    className="relative z-10 block"
                  >
                    {item.name}
                  </motion.span>

                  {isActive && (
                    <motion.span
                      layoutId="nav-active-bg"
                      className="absolute inset-0 z-0 rounded-full bg-[#1d7d73]/12 ring-1 ring-[#1d7d73]/15 shadow-[0_6px_18px_rgba(29,125,115,0.12)]"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    />
                  )}

                  {!isActive && hoveredPath === item.href && (
                    <motion.span
                      layoutId="nav-hover-bg"
                      className="absolute inset-0 z-0 rounded-full bg-[#1d7d73]/10"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Side Buttons */}
          <div className="flex items-center justify-end gap-2.5">
            {/* Profile Icon */}
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45 }}
            >
              <Link
                href={profileHref}
                aria-label={userEmail ? "Open profile" : "Sign in"}
                className="hidden md:inline-flex h-10 w-11 shrink-0 items-center justify-center rounded-full border border-[#0c5019]/20 bg-[#0c5019]/10 text-[#0c5019] transition-colors hover:bg-[#0c5019] hover:text-white sm:h-11"
              >
                <User size={19} strokeWidth={2.2} />
              </Link>
            </motion.div>

            {/* Support Button (Desktop) */}
            <motion.button
              type="button"
              aria-label="Support"
              onClick={() => router.push("/support")}
              whileHover={{ backgroundColor: "rgba(12, 80, 25, 0.1)" }}
              whileTap={{ scale: 0.98 }}
              className="hidden md:inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full p-0 text-[#1d7d73] transition-all duration-300 sm:h-11 sm:w-auto sm:gap-2 sm:rounded-full sm:px-5 sm:text-sm sm:font-bold"
            >
              <IconSupport />
              <span className="sr-only sm:not-sr-only">Support</span>
            </motion.button>

            {/* Bulk Buy Button (Desktop / Tablet) */}
            <motion.a
              href={bulkBuyHref}
              target="_blank"
              rel="noreferrer"
              aria-label="Bulk buy enquiry on WhatsApp"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              whileHover={{
                scale: 1.03,
                boxShadow: "0 10px 25px -5px rgba(12, 80, 25, 0.4)",
                backgroundImage: "linear-gradient(to right, #0c5019, #176b25)",
              }}
              whileTap={{ scale: 0.97 }}
              className="hidden sm:inline-flex h-10 w-10 shrink-0 items-center justify-center gap-2.5 rounded-full bg-[#25D366] p-0 text-sm font-bold text-white shadow-md shadow-[#25D366]/25 transition-all duration-300 sm:h-11 sm:w-auto sm:px-6"
            >
              <FaWhatsapp color="#ffffff" className="h-5 w-5" aria-hidden="true" />
              <span className="text-white font-extrabold sr-only sm:not-sr-only" style={{ color: "#ffffff" }}>
                Bulk Buy
              </span>
            </motion.a>

            {/* Profile Icon (Mobile) */}
            <Link
              href={profileHref}
              aria-label={userEmail ? "Open profile" : "Sign in"}
              className="flex md:hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0c5019]/10 text-[#0c5019] border border-[#0c5019]/20 transition-colors hover:bg-[#0c5019] hover:text-white"
            >
              <User size={19} strokeWidth={2.2} />
            </Link>

            {/* Mobile Menu Open Icon */}
            <motion.button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open Navigation Menu"
              whileTap={{ scale: 0.9 }}
              className="flex md:hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0c5019]/10 text-[#0c5019] border border-[#0c5019]/20 transition-colors hover:bg-[#0c5019] hover:text-white"
            >
              <Menu size={20} />
            </motion.button>
          </div>

        </div>
      </header>

      {/* Full-Screen Premium Mobile Drawer Modal */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] flex flex-col bg-[#fafaf2] text-[#0a0a0a] md:hidden overflow-hidden"
          >
            {/* Drawer Header (Flush at top with Logo & Close Button) */}
            <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-[#b6b7b1]/20 bg-[#fcfcf4] px-4 shadow-sm">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3"
              >
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white border border-gray-100">
                  <img
                    src={optimizeCloudinaryUrl(logoSrc, { width: 96 })}
                    alt={siteName}
                    width={40}
                    height={40}
                    className="h-full w-full object-contain p-1.5"
                    onError={handleLogoError}
                  />
                </span>
                <span className="nav-brand-text truncate text-xl font-extrabold tracking-tighter text-[#37363a]">
                  {siteName}
                </span>
              </Link>

              {/* Close (X) Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="grid h-10 w-10 place-items-center rounded-full bg-[#0c5019]/10 text-[#0c5019] border border-[#0c5019]/20 transition-colors active:scale-90"
              >
                <X size={22} />
              </button>
            </div>

            {/* Scrollable Drawer Content */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              
              {/* Premium User Profile Card */}
              {userEmail ? (
                <div className="rounded-3xl border border-[#c0c9bb]/30 bg-white p-4 shadow-sm space-y-3">
                  {/* Account Header */}
                  <Link
                    href="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-tr from-[#0c5019] to-[#1d7d73] text-white font-extrabold text-lg shadow-md">
                        {userEmail.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-[#0a0a0a] truncate">
                            {userEmail.split("@")[0]}
                          </span>
                        </div>
                        <span className="block truncate text-xs text-[#717a6e]">
                          {userEmail}
                        </span>
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-[#717a6e] group-hover:text-[#0c5019] transition-colors" />
                  </Link>

                  {/* Profile Quick Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#c0c9bb]/15">
                    <Link
                      href="/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#fafaf2] py-2.5 px-3 text-xs font-bold text-[#0c5019] border border-[#c0c9bb]/20 hover:bg-[#eaf3e8] transition-colors"
                    >
                      <Package size={15} />
                      <span>My Orders</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center justify-center gap-2 rounded-xl bg-rose-50 border border-rose-200/80 py-2.5 px-3 text-xs font-bold text-rose-600 hover:bg-rose-600 hover:text-white active:scale-95 transition-all shadow-xs"
                    >
                      <LogOut size={15} />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-3xl border border-[#c0c9bb]/30 bg-white p-4 shadow-sm flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#eaf3e8] text-[#0c5019]">
                      <User size={22} />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-sm font-bold text-[#0a0a0a]">
                        Welcome Guest
                      </span>
                      <span className="block text-xs text-[#717a6e]">
                        Sign in to track orders
                      </span>
                    </div>
                  </div>

                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0c5019] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#00370c] transition-all"
                    style={{ color: "#ffffff" }}
                  >
                    <LogIn size={14} />
                    <span className="text-white font-bold" style={{ color: "#ffffff" }}>
                      Sign In
                    </span>
                  </Link>
                </div>
              )}

              {/* Main Navigation Section */}
              <div className="space-y-1">
                <span className="block text-[10px] font-bold text-[#0c5019] uppercase tracking-[0.15em] mb-2 px-1">
                  Navigation
                </span>

                {navItems.map((item) => {
                  const IconComp = item.icon;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3.5 rounded-2xl px-3.5 py-3 text-base font-bold text-[#0a0a0a] transition-colors hover:bg-[#eaf3e8] hover:text-[#0c5019] active:scale-[0.98]"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#eaf3e8] text-[#0c5019]">
                        <IconComp size={18} strokeWidth={2} />
                      </span>
                      <span className="flex-1">{item.name}</span>
                      <ChevronRight size={16} className="text-[#717a6e]" />
                    </Link>
                  );
                })}
              </div>

              <div className="border-t border-[#c0c9bb]/30 my-2" />

              {/* Support & WhatsApp Actions */}
              <div className="space-y-2.5 pb-6">
                <Link
                  href="/support"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3.5 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#0c5019] border border-[#c0c9bb]/30 hover:bg-[#eaf3e8] transition-colors shadow-xs"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#eaf3e8] text-[#0c5019]">
                    <Headphones size={18} strokeWidth={2} />
                  </span>
                  <span className="flex-1">Customer Support</span>
                  <ChevronRight size={16} className="text-[#717a6e]" />
                </Link>

                {/* Bulk Buy WhatsApp Button */}
                <a
                  href={bulkBuyHref}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2.5 rounded-full bg-[#25D366] py-3.5 text-sm font-extrabold shadow-md hover:bg-[#128c7e] transition-colors"
                  style={{ color: "#ffffff" }}
                >
                  <FaWhatsapp color="#ffffff" className="h-5 w-5 shrink-0" />
                  <span className="text-white font-extrabold" style={{ color: "#ffffff" }}>
                    Bulk Buy on WhatsApp
                  </span>
                </a>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
