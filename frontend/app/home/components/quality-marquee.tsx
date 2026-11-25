"use client";

import { useEffect, useState } from "react";
import {
  FiCheckCircle,
  FiRefreshCw,
  FiCompass,
  FiShield,
  FiTruck,
} from "react-icons/fi";
import { RatingStars } from "./navbar-icons";
import { fetchPublicSettings } from "../../utils/public-settings";

type Feature = {
  title: string;
  sub: string;
  Icon: any;
};

type MarqueeItem = {
  label: string;
  Icon: any;
};

const features: Feature[] = [
  { title: "Quality Checked", sub: "Batch-aware care standards", Icon: FiShield },
  { title: "Clear Guidance", sub: "Usage, storage and expiry details", Icon: FiCompass },
  { title: "Trusted Wellness", sub: "Thoughtful everyday care", Icon: FiCheckCircle },
  { title: "Support Ready", sub: "Order and product help", Icon: FiRefreshCw },
];

const marqueeItems: MarqueeItem[] = [
  { label: "Quality checked", Icon: FiShield },
  { label: "Clear dosage details", Icon: FiCompass },
  { label: "Wellness focused", Icon: FiCheckCircle },
  { label: "Fast delivery", Icon: FiTruck },
  { label: "Storage guidance", Icon: FiShield },
  { label: "Helpful support", Icon: FiRefreshCw },
];

const marqueeHalf = Array.from({ length: 6 }).flatMap(() => marqueeItems);
const loop = [...marqueeHalf, ...marqueeHalf];

export default function QualityMarquee() {
  const [customerCount, setCustomerCount] = useState(7000);

  useEffect(() => {
    let mounted = true;
    fetchPublicSettings()
      .then((settings) => {
        const count = Number(settings.homepage?.lovedCustomerCount ?? 7000);
        if (mounted && Number.isFinite(count)) setCustomerCount(Math.max(0, count));
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section className="py-6 bg-gradient-to-b from-transparent via-slate-50/50 to-transparent">
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        
        {/* Top Header Section */}
        <div className="flex flex-col items-center text-center gap-3 py-4 max-w-2xl mx-auto">
          <div className="flex items-center gap-1.5 text-amber-500 bg-amber-50/80 border border-amber-100/60 px-3.5 py-1 rounded-full shadow-sm">
            <RatingStars />
          </div>

          <h2 className="text-sm md:text-base font-extrabold tracking-[0.2em] uppercase text-slate-900">
            Loved by {customerCount.toLocaleString("en-IN")}+ customers
          </h2>

          <p className="text-xs md:text-sm text-slate-500 font-medium">
            Quality details, careful packaging, and support that keep people coming back.
          </p>
        </div>

        {/* Features Cards Grid */}
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f) => (
            <div
              key={f.title}
              className="group relative bg-white/80 backdrop-blur-sm border border-slate-100 rounded-2xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_30px_rgba(0,0,0,0.06)] hover:border-teal-500/20 transition-all duration-300 flex items-start gap-4"
            >
              <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-100/60 text-[#1d7d73] flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110">
                <f.Icon size={20} />
              </div>

              <div className="min-w-0 text-left">
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  {f.title}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
                  {f.sub}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Sleek Infinite Marquee Banner */}
        <div className="mt-10 relative overflow-hidden rounded-2xl bg-slate-900 text-white py-4 shadow-xl shadow-slate-900/10">
          
          {/* Subtle Side Fades */}
          <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-slate-900 to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-slate-900 to-transparent z-10 pointer-events-none" />

          <div className="marquee flex items-center gap-10 px-4">
            {loop.map((item, idx) => (
              <div
                key={`${item.label}-${idx}`}
                className="flex items-center gap-2.5 text-xs font-semibold tracking-wide uppercase text-slate-200 whitespace-nowrap flex-shrink-0"
              >
                <span className="w-6 h-6 rounded-full bg-[#1d7d73]/20 text-[#fff] flex items-center justify-center flex-shrink-0">
                  <item.Icon size={13} />
                </span>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <style jsx>{`
          .marquee {
            width: max-content;
            animation: marquee 45s linear infinite;
            will-change: transform;
          }

          .marquee:hover {
            animation-play-state: paused;
          }

          @keyframes marquee {
            0% {
              transform: translateX(0);
            }

            100% {
              transform: translateX(-50%);
            }
          }

          @media (max-width: 767px) {
            .marquee {
              animation-duration: 55s;
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .marquee {
              animation: none;
              width: auto;
              overflow-x: auto;
            }
          }
        `}</style>
      </div>
    </section>
  );
}
