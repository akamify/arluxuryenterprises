"use client";

import { FlaskConical, Droplets } from "lucide-react";
import { defaultProductDetailContent, type ProductDetailContent } from "../../utils/public-settings";

type ScienceContent = NonNullable<ProductDetailContent["science"]>;

export default function ScienceOfCalm({ content }: { content?: ScienceContent }) {
  const science = {
    ...defaultProductDetailContent.science,
    ...(content || {}),
  };
  const cards = [
    ...(science.cards || []),
    ...(defaultProductDetailContent.science?.cards || []),
  ].slice(0, 2);

  return (
    <section className="w-full py-2 md:pb-8">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-5 md:px-16">
        <div className="text-center mb-5 sm:mb-8 md:mb-16 max-w-3xl mx-auto">
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-[#1a1c18] mb-2 sm:mb-4">
            {science.heading || "The Science of Calm"}
          </h2>
          <p className="text-[#717a6e] text-sm sm:text-base md:text-lg leading-relaxed">
            {science.subtitle}
          </p>
        </div>

        {/* Bento Grid Container */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 auto-rows-auto md:auto-rows-[minmax(280px,_auto)]">
          {/* Pair 1: Adaptogenic Core (Text) + Botanical Purity (Image) */}
          <div className="flex flex-col rounded-2xl border border-[#00370c]/10 bg-[#F6FAF4] overflow-hidden shadow-xs md:contents">
            {/* Card 1: Text Focus (Adaptogenic Core) */}
            <div className="p-4 sm:p-6 md:p-10 flex flex-col justify-center gap-3 md:gap-5 md:bg-[#F6FAF4] md:rounded-2xl md:border md:border-[#00370c]/5 md:shadow-xs">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#EAF3E8] flex items-center justify-center text-[#0c5019]">
                <FlaskConical size={20} className="sm:hidden" />
                <FlaskConical size={24} className="hidden sm:block" />
              </div>
              <div>
                <h3 className="font-serif text-lg sm:text-xl md:text-2xl font-bold text-[#1a1c18] mb-1.5 sm:mb-2.5">
                  {cards[0]?.title}
                </h3>
                <p className="text-xs sm:text-sm md:text-base text-[#717a6e] leading-relaxed">
                  {cards[0]?.description}
                </p>
              </div>
            </div>

            {/* Card 2: Image Focus (Botanical Purity) */}
            <div className="relative overflow-hidden group min-h-[180px] sm:min-h-[240px] md:min-h-[280px] md:col-span-2 md:rounded-2xl md:bg-[#F6FAF4]">
              <img
                src={cards[0]?.imageUrl || ""}
                alt={`${cards[0]?.imageTitle || "Botanical Purity"} - Product detail`}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent flex items-end p-4 sm:p-6 md:p-10">
                <h3 className="font-serif text-xl sm:text-2xl md:text-3xl font-bold text-white">
                  {cards[0]?.imageTitle}
                </h3>
              </div>
            </div>
          </div>

          {/* Pair 2: Mindful Ritual (Image) + Deep Hydration (Text) */}
          <div className="flex flex-col rounded-2xl border border-[#00370c]/10 bg-[#F6FAF4] overflow-hidden shadow-xs md:contents">
            {/* Card 3: Image Focus (Mindful Ritual) */}
            <div className="relative overflow-hidden group min-h-[180px] sm:min-h-[240px] md:min-h-[280px] md:col-span-2 md:rounded-2xl md:bg-[#F6FAF4]">
              <img
                src={cards[1]?.imageUrl || ""}
                alt={`${cards[1]?.imageTitle || "Mindful Ritual"} - Product detail`}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent flex items-end p-4 sm:p-6 md:p-10">
                <h3 className="font-serif text-xl sm:text-2xl md:text-3xl font-bold text-white">
                  {cards[1]?.imageTitle}
                </h3>
              </div>
            </div>

            {/* Card 4: Text Focus (Deep Hydration) */}
            <div className="p-4 sm:p-6 md:p-10 flex flex-col justify-center gap-3 md:gap-5 md:bg-[#F6FAF4] md:rounded-2xl md:border md:border-[#00370c]/5 md:shadow-xs">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#EAF3E8] flex items-center justify-center text-[#0c5019]">
                <Droplets size={20} className="sm:hidden" />
                <Droplets size={24} className="hidden sm:block" />
              </div>
              <div>
                <h3 className="font-serif text-lg sm:text-xl md:text-2xl font-bold text-[#1a1c18] mb-1.5 sm:mb-2.5">
                  {cards[1]?.title}
                </h3>
                <p className="text-xs sm:text-sm md:text-base text-[#717a6e] leading-relaxed">
                  {cards[1]?.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
