import type { Metadata } from "next";
import FAQSection from "../components/FAQSection";
export const metadata: Metadata = { title: "Frequently Asked Questions", description: "Answers about the AR CLEAN ₹299 combo, included products, usage and orders." };
export default function FaqsPage() { return <main><FAQSection standalone /></main>; }
