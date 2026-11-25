"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion"; // Modern animations ke liye
import {
  FiFacebook,
  FiInstagram,
  FiMail,
  FiMapPin,
  FiPhone,
  FiTwitter,
  FiYoutube,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa6";
import { ChevronRight } from "lucide-react"; // Sleek arrow icon
import {
  buildWhatsAppUrl,
  defaultPublicSettings,
  fetchPublicSettings,
} from "../utils/public-settings";
import { cachedFetch, getCachedJson } from "../utils/cachedFetch";
import { buildProductHref } from "../utils/productUrl";

const PRODUCT_ENDPOINT = "/api/user/show-product?page=1&limit=1";
const FALLBACK_LOGO = "/logo-small.png";

type FooterProduct = {
  product_id?: number | string;
  name?: string;
  title?: string;
};

function getFooterProduct(payload: unknown): FooterProduct | null {
  if (!payload || typeof payload !== "object") return null;

  const data = payload as {
    products?: FooterProduct[];
    data?: FooterProduct[] | { products?: FooterProduct[] };
  };
  const products = Array.isArray(data.products)
    ? data.products
    : Array.isArray(data.data)
      ? data.data
      : data.data?.products;

  const product = products?.[0];
  return product?.product_id ? product : null;
}

const siteDescription =
  process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
  "Focused wellness care with one carefully presented product, clear details, and direct support.";

const links = {
  shop: [
    { label: "Product", href: "/product" },
    { label: "Bulk Buy", href: "" },
    { label: "Profile", href: "/profile" },
  ],
  help: [
    { label: "Orders", href: "/orders" },
    { label: "Shipping Info", href: "/shipping-info" },
    { label: "Contact", href: "/contact" },
  ],
  policy: [
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms & Conditions", href: "/terms-and-conditions" },
    { label: "Refund Policy", href: "/refund-policy" },
    { label: "Return / Exchange", href: "/return-policy" },
  ],
};

const trustItems = ["Secure payments", "Verified product details", "Customer support"];

// Framer Motion Variants for Staggered Animations
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15, // Har ek column ek ke baad ek aayega
      delayChildren: 0.1,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 30 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 250, damping: 25 },
  },
};

function FooterColumn({
  title,
  items,
  bulkBuyHref,
}: {
  title: string;
  items: Array<{ label: string; href: string }>;
  bulkBuyHref?: string;
}) {
  return (
    <motion.div variants={itemVariants} className="flex flex-col">
      <h3 className="mb-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#37363a]/60 sm:mb-6 sm:text-sm sm:tracking-[0.2em]">
        {title}
      </h3>
      <ul className="flex flex-col gap-2.5 sm:gap-3.5">
        {items.map((item) => (
          <li key={item.label}>
            <Link
              href={item.label === "Bulk Buy" ? bulkBuyHref || "#" : item.href}
              target={item.label === "Bulk Buy" ? "_blank" : undefined}
              rel={item.label === "Bulk Buy" ? "noreferrer" : undefined}
              className="group flex w-fit items-center text-sm font-medium text-[#5f5d62] transition-colors duration-300 hover:text-[#1d7d73] sm:text-[15px]"
            >
              {/* Animated Arrow on Hover */}
              <ChevronRight className="mr-0 w-0 h-4 opacity-0 transition-all duration-300 ease-out group-hover:mr-1 group-hover:w-4 group-hover:opacity-100" />
              <span className="transition-transform duration-300 ease-out group-hover:translate-x-1">
                {item.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

export default function Footer() {
  const [settings, setSettings] = useState(defaultPublicSettings);
  const [logoSrc, setLogoSrc] = useState(
    defaultPublicSettings.seo?.logoUrl || FALLBACK_LOGO
  );
  const [productHref, setProductHref] = useState("/product");

  const social = settings.socialLinks || {};
  const year = new Date().getFullYear();
  const bulkBuyHref = buildWhatsAppUrl(settings.supportPhone);

  const socialLinks = useMemo(
    () => [
      { label: "Instagram", href: social.instagram, icon: <FiInstagram /> },
      { label: "Facebook", href: social.facebook, icon: <FiFacebook /> },
      { label: "YouTube", href: social.youtube, icon: <FiYoutube /> },
      { label: "Twitter", href: social.twitter, icon: <FiTwitter /> },
    ],
    [social.facebook, social.instagram, social.twitter, social.youtube]
  );

  useEffect(() => {
    fetchPublicSettings()
      .then((nextSettings) => {
        setSettings(nextSettings);
        setLogoSrc(nextSettings.seo?.logoUrl || FALLBACK_LOGO);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const cached = getCachedJson(PRODUCT_ENDPOINT);
    const cachedProduct = getFooterProduct(cached?.data || cached);
    if (cachedProduct) return;

    cachedFetch(PRODUCT_ENDPOINT, undefined, 600000, true)
      .then((response) => response.json())
      .then((payload) => {
        const product = getFooterProduct(payload);
        if (!product) return;
        setProductHref(buildProductHref({
          id: product.product_id!,
          name: product.name || product.title,
        }));
      })
      .catch(() => undefined);
  }, []);

  return (
    <footer className="relative overflow-hidden bg-[#fcfcf4] border-t border-[#b6b7b1]/30 py-6 sm:pb-8 sm:pt-10">
      {/* Subtle Background Accent */}
      <div className="absolute top-0 right-0 -z-10 h-96 w-96 translate-x-1/3 -translate-y-1/3 rounded-full bg-[#1d7d73] opacity-[0.03] blur-3xl"></div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.1 }} // Scroll karne par trigger hoga
        className="relative z-10 mx-auto max-w-[1400px] px-5 sm:px-6 md:px-12"
      >
        <div className="grid grid-cols-2 gap-x-6 gap-y-7 lg:grid-cols-[1.8fr_1fr_1fr_1fr] lg:gap-16">

          {/* Brand Info Column */}
          <motion.div variants={itemVariants} className="col-span-2 flex flex-col lg:col-span-1">
            <Link
              href="/"
              aria-label={`${settings.storeName} home`}
              className="group inline-flex w-fit items-center gap-3 focus:outline-none"
            >
              <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm border border-gray-100 transition-transform duration-500 group-hover:rotate-[-5deg] group-hover:scale-105">
                <img
                  src={logoSrc}
                  alt={settings.storeName}
                  className="h-full w-full object-contain"
                  onError={() => setLogoSrc(FALLBACK_LOGO)}
                />
              </span>
              <span className="text-3xl font-black tracking-tighter text-[#37363a] transition-colors group-hover:text-[#1d7d73]">
                {settings.storeName}
              </span>
            </Link>

            <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-[#5f5d62]">
              {siteDescription}
            </p>

            {/* Contact Info */}
            <div className="mt-8 flex flex-col gap-4 text-[15px] font-medium text-[#37363a]">
              <a
                href={bulkBuyHref}
                target="_blank"
                rel="noreferrer"
                className="group flex w-fit items-center gap-3 rounded-full border border-[#25D366]/30 bg-[#25D366] px-5 py-2.5 font-bold text-white transition-all duration-300 hover:bg-[#128C7E] hover:text-white hover:shadow-md hover:shadow-[#25D366]/20 active:scale-95"
              >
                <FaWhatsapp color="#ffffff" className="text-lg transition-transform group-hover:scale-110 group-hover:-rotate-12" />
                <span className="text-white">Bulk Buy Enquiry</span>
              </a>

              {settings.supportEmail && (
                <a
                  href={`mailto:${settings.supportEmail}`}
                  className="group flex w-fit items-center gap-3 transition-colors hover:text-[#1d7d73]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm transition-transform group-hover:scale-110 text-[#5f5d62] group-hover:text-[#1d7d73]">
                    <FiMail className="text-sm" />
                  </span>
                  <span>{settings.supportEmail}</span>
                </a>
              )}

              {settings.supportPhone && (
                <a
                  href={`tel:${settings.supportPhone}`}
                  className="group flex w-fit items-center gap-3 transition-colors hover:text-[#1d7d73]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm transition-transform group-hover:scale-110 text-[#5f5d62] group-hover:text-[#1d7d73]">
                    <FiPhone className="text-sm" />
                  </span>
                  <span>{settings.supportPhone}</span>
                </a>
              )}

              {settings.address && (
                <div className="flex items-start gap-3 mt-1">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white shadow-sm text-[#5f5d62]">
                    <FiMapPin className="text-sm" />
                  </span>
                  <span className="max-w-[250px] leading-snug pt-1">
                    {settings.address}
                  </span>
                </div>
              )}
            </div>

            {/* Social Icons */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {socialLinks.map((item) => {
                if (!item.href) return null;
                return (
                  <motion.a
                    key={item.label}
                    href={item.href}
                    aria-label={item.label}
                    target="_blank"
                    rel="noreferrer"
                    whileHover={{ y: -4, scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-[#5f5d62] shadow-sm transition-colors hover:border-[#1d7d73] hover:bg-[#1d7d73] hover:text-white"
                  >
                    <span className="text-lg">{item.icon}</span>
                  </motion.a>
                );
              })}
            </div>
          </motion.div>

          {/* Links Columns */}
          <FooterColumn
            title="Shop"
            items={links.shop.map((item) => item.label === "Product" ? { ...item, href: productHref } : item)}
            bulkBuyHref={bulkBuyHref}
          />
          <FooterColumn title="Help" items={links.help} />
          <FooterColumn title="Policy" items={links.policy} />
        </div>

        {/* Bottom Bar: Copyright & Trust Pills */}
        <motion.div
          variants={itemVariants}
          className="mt-7 flex flex-col items-start justify-between gap-4 border-t border-[#b6b7b1]/30 pt-5 sm:mt-8 sm:items-center sm:gap-6 sm:pt-8 lg:flex-row"
        >
          <span className="text-left text-sm font-medium text-[#5f5d62]">
            © {year} {settings.storeName}. All rights reserved.
          </span>

          <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-center sm:gap-2.5">
            {trustItems.map((item) => (
              <span
                key={item}
                className="cursor-default rounded-full border border-gray-200 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#5f5d62] shadow-sm transition-all duration-300 hover:border-[#1d7d73] hover:text-[#1d7d73] hover:shadow-md hover:-translate-y-0.5 sm:px-4 sm:py-2 sm:text-[11px] sm:tracking-wider"
              >
                {item}
              </span>
            ))}
          </div>

          <p className="text-left text-sm font-medium text-[#5f5d62]">
            Developed by <b className="text-[#37363a] transition-colors hover:text-[#1d7d73] cursor-pointer">Akamify</b>
          </p>
        </motion.div>
      </motion.div>
    </footer>
  );
}
