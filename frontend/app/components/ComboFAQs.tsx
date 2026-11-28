import { Plus } from "lucide-react";
import { getStoreFAQs } from "@/server/storefront";

export default async function ComboFAQs() {
  const comboFAQs = await getStoreFAQs();
  return <div className="ar-faq-list">{comboFAQs.map(({ q, a }, index) => <details key={q} name="ar-clean-combo-faqs" open={index === 0}>
    <summary><span className="ar-faq-number">0{index + 1}</span><span className="ar-faq-question">{q}</span><span className="ar-faq-toggle"><Plus size={17} aria-hidden="true" /></span></summary>
    <div className="ar-faq-answer"><p>{a}</p></div>
  </details>)}</div>;
}
