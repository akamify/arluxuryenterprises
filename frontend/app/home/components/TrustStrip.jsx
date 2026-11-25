import { ShieldCheck, Compass, CheckCircle, RotateCcw, Truck, Lock } from "lucide-react";

const trustItems = [
  {
    icon: ShieldCheck,
    title: "Quality Checked",
    desc: "Batch-tested for purity and potency",
  },
  {
    icon: Compass,
    title: "Clear Guidance",
    desc: "Usage, storage, and expiry details",
  },
  {
    icon: CheckCircle,
    title: "Trusted Wellness",
    desc: "Thoughtful everyday care",
  },
  {
    icon: Truck,
    title: "Fast Delivery",
    desc: "Express shipping across India",
  },
];

export default function TrustStrip() {
  return (
    <section className="border-y border-[#c0c9bb]/20 py-8">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-8">
          {trustItems.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="flex flex-col items-center text-center gap-2.5 md:gap-3"
            >
              {/* Icon circle */}
              <div className="w-12 h-12 rounded-full bg-[#f6faf4] border border-[#eaf3e8] flex items-center justify-center text-[#0c5019] flex-shrink-0">
                <Icon size={22} strokeWidth={1.8} />
              </div>

              {/* Title */}
              <span className="text-[11px] font-bold text-[#0c5019] uppercase tracking-[0.1em] leading-tight">
                {title}
              </span>

              {/* Desc - hidden on very small screens for cleanliness */}
              <p className="hidden sm:block text-xs text-[#4d4d4d] font-medium leading-relaxed max-w-[120px]">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
