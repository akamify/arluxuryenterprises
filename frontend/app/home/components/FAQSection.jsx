"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { fetchPublicSettings } from "../../utils/public-settings";

const DEFAULT_FAQS = [
  {
    id: "q1",
    q: "How do I place an order?",
    a: "Click Buy Now on the homepage or product page, choose your quantity, add your delivery details, and complete checkout securely.",
  },
  {
    id: "q2",
    q: "How long does delivery take?",
    a: "Orders are usually dispatched within 1-2 business days. Delivery commonly takes 3-7 business days depending on your location.",
  },
  {
    id: "q3",
    q: "Can I buy in bulk?",
    a: "Yes. Use the Bulk Buy or WhatsApp button to share your requirement, quantity, and location. Our team will confirm availability and pricing.",
  },
  {
    id: "q4",
    q: "What payment methods are supported?",
    a: "You can complete payment during checkout using the available secure payment options shown on the payment screen.",
  },
  {
    id: "q5",
    q: "What is your return policy?",
    a: "Returns are handled as per the return policy shown on the website. Please contact support with your order details before sending anything back.",
  },
  {
    id: "q6",
    q: "How can I track my order?",
    a: "After dispatch, tracking details are shared through the available order updates. You can also check your order status from your account.",
  },
  {
    id: "q7",
    q: "How should I check product details?",
    a: "Open the product details page to review pricing, quantity, product images, usage guidance, weight, expiry, and other listed information.",
  },
  {
    id: "q8",
    q: "How do I contact customer support?",
    a: "You can contact support through the WhatsApp button, support phone, or support email listed on the website footer.",
  },
];

function FAQItem({ item, isOpen, onToggle }) {
  return (
    <div className="border-b border-[#c0c9bb]/20 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between py-5 text-left gap-4 group focus:outline-none"
        aria-expanded={isOpen}
      >
        <span
          className={`font-medium text-base leading-snug pr-2 transition-colors duration-300 ${
            isOpen ? "text-[#0c5019] font-bold" : "text-[#1a1c18] group-hover:text-[#0c5019]"
          }`}
        >
          {item.q}
        </span>

        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className={`shrink-0 grid place-items-center w-8 h-8 rounded-full border transition-colors duration-300 ${
            isOpen
              ? "border-[#0c5019]/30 bg-[#eaf3e8] text-[#0c5019]"
              : "border-[#c0c9bb]/30 bg-white text-[#717a6e] group-hover:border-[#0c5019]/40 group-hover:text-[#0c5019]"
          }`}
        >
          <ChevronDown size={16} strokeWidth={2.5} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <p className="pb-5 text-[#4d4d4d] text-sm leading-relaxed">
              {item.a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FAQSection({ faqs = DEFAULT_FAQS }) {
  const [items, setItems] = useState(faqs);
  const [openId, setOpenId] = useState("q1");

  useEffect(() => {
    let mounted = true;
    fetchPublicSettings()
      .then((settings) => {
        const nextFaqs = Array.isArray(settings.faqs) && settings.faqs.length
          ? settings.faqs
            .map((item, index) => ({
              id: item.id || `faq-${index}`,
              q: item.q || "",
              a: item.a || "",
            }))
            .filter((item) => item.q && item.a)
          : faqs;
        if (!mounted) return;
        setItems(nextFaqs);
        setOpenId(nextFaqs[0]?.id || null);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [faqs]);

  if (!items || items.length === 0) return null;

  return (
    <section className="bg-white py-10 md:py-16 px-5 sm:px-6 lg:px-9">
      <div className="mx-auto max-w-[1280px]">
        <div className="grid grid-cols-1 gap-8 items-start">
          <div>
            <h2
              className="font-serif text-[#00370c] font-semibold leading-[1.1] tracking-tight mb-2"
              style={{ fontSize: "clamp(26px, 2.4vw, 38px)" }}
            >
              Common Questions
            </h2>
            <p className="text-[#4d4d4d] text-base leading-relaxed max-w-md">
              Everything you need to know before placing your first order.
            </p>
          </div>

          <div className="divide-y-0 rounded-[24px] border border-[#c0c9bb]/20 bg-[#fafaf2] px-5 sm:px-6 lg:px-8 py-2 shadow-sm">
            {items.map((item) => (
              <FAQItem
                key={item.id}
                item={item}
                isOpen={openId === item.id}
                onToggle={() => setOpenId(openId === item.id ? null : item.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
