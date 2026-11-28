import Link from "next/link";
import { ArrowUpRight, Headphones, MessageCircle } from "lucide-react";
import ComboFAQs from "./ComboFAQs";

export default function FAQSection({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? "h1" : "h2";
  return <section id="faq" className={`ar-faq-section${standalone ? " ar-faq-standalone" : ""}`} aria-labelledby="faq-section-title">
    <div className="ar-container ar-faq-grid">
      <div className="ar-faq-intro"><span className="ar-faq-eyebrow"><MessageCircle size={14} /> FREQUENTLY ASKED QUESTIONS</span>
        <Heading id="faq-section-title">A little clarity.<br /><span className="ar-underline">A lot simpler.</span></Heading>
        <p>What’s in the pack, how to use it, and what to expect. Get to know your everyday essentials.</p>
        <Link href="/contact" className="ar-faq-help"><span className="ar-faq-help-icon"><Headphones size={23} strokeWidth={1.5} /></span><span><strong>Still have a question?</strong><small>Talk to our team</small></span><ArrowUpRight size={19} /></Link>
        <span className="ar-faq-footnote">Clear details. Thoughtful everyday care.</span>
      </div>
      <ComboFAQs />
    </div>
  </section>;
}
