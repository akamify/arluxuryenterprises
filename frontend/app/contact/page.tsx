import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ContactDetails from "../components/ContactDetails";
export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact AR CLEAN for combo pack information, order updates and customer support.",
};
export default function ContactPage() {
  return (
    <main className="ar-container ar-info-page">
      <div className="ar-page-heading">
        <span className="ar-eyebrow">AR CLEAN · HERE TO HELP</span>
        <h1>Let’s talk.</h1>
        <p>
          A question about the combo, an ingredient, or an order? Get in touch
          with our team.
        </p>
      </div>
      <div className="ar-info-grid">
        <section className="ar-info-card">
          <h2>Contact our team</h2>
          <p>A R Luxury Enterprises · AR CLEAN</p>
          <ContactDetails />
        </section>
        <section className="ar-info-card">
          <h2>Help us help you.</h2>
          <p>
            For an existing order, keep your order ID and the email or phone
            number used at checkout ready. Include a clear description of your
            question.
          </p>
          <p>
            For a damaged or incorrect item, keep the packaging and relevant
            photos or an unboxing video available when contacting support.
          </p>
          <Link href="/orders" className="ar-button ar-button-outline">
            View My Orders <ArrowRight size={17} />
          </Link>
        </section>
      </div>
      <div className="ar-info-callout">
        <div>
          <h2>The answer might be right here.</h2>
          <p>Find details about the pack, usage, delivery and order support.</p>
        </div>
        <Link href="/faqs" className="ar-button ar-button-navy">
          Read FAQs <ArrowRight size={18} />
        </Link>
      </div>
    </main>
  );
}
