import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ComboFAQs from "../components/ComboFAQs";
export const metadata: Metadata = { title: "Frequently Asked Questions", description: "Answers about the AR CLEAN ₹299 combo, included products, usage and orders." };
export default function FaqsPage() {
  return <main className="ar-container ar-info-page"><div className="ar-page-heading"><span className="ar-eyebrow">GOOD QUESTIONS. CLEAR ANSWERS.</span><h1>A little more about<br />your everyday combo.</h1><p>Everything you need to know before your essentials arrive.</p></div><ComboFAQs /><div className="ar-info-callout"><div><h2>Still have a question?</h2><p>For ingredients, product details or help with an order, get in touch.</p></div><Link href="/contact" className="ar-button ar-button-navy">Contact Support <ArrowRight size={18} /></Link></div></main>;
}
