"use client";

import { Check } from "lucide-react";
import { defaultProductDetailContent, type ProductDetailContent } from "../../utils/public-settings";

type RitualContent = NonNullable<ProductDetailContent["ritual"]>;

export default function RitualGuidance({ content }: { content?: RitualContent }) {
  const ritual = {
    ...defaultProductDetailContent.ritual,
    ...(content || {}),
  };
  const steps = [
    ...(ritual.steps || []),
    ...(defaultProductDetailContent.ritual?.steps || []),
  ].slice(0, 3);

  return (
    <section className="w-full bg-[#F6FAF4] py-4 sm:py-6 md:py-8 border-y border-[#00370c]/10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-5 md:px-16 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 lg:gap-16 items-center">
        {/* Left Column: Text & Step List */}
        <div className="flex flex-col justify-center pr-0 md:pr-6">
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-[#1a1c18] mb-2 sm:mb-4">
            {ritual.heading || "Ritual Guidance"}
          </h2>
          <p className="text-[#717a6e] text-sm sm:text-base md:text-lg mb-4 sm:mb-6 md:mb-8 leading-relaxed">
            {ritual.subtitle}
          </p>

          <ul className="flex flex-col gap-4 sm:gap-6 md:gap-8">
            {steps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3 sm:gap-4 md:gap-5">
                <div className="mt-0.5 flex-shrink-0 text-[#0c5019] bg-white w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shadow-xs border border-[#00370c]/10">
                  <Check size={15} strokeWidth={2.5} />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base md:text-lg font-bold text-[#1a1c18]">
                    {step.title}
                  </h4>
                  <p className="text-xs sm:text-sm md:text-base text-[#717a6e] mt-1 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Column: Imagery */}
        <div className="w-full">
          <div className="overflow-hidden rounded-2xl shadow-[0px_20px_40px_rgba(12,80,25,0.08)] bg-white">
            <img
              src={ritual.imageUrl || ""}
              alt="Ritual Guidance - Lifestyle skincare routine"
              className="w-full h-auto object-cover aspect-[4/3]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
