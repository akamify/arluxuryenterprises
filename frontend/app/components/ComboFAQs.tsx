import { ChevronDown } from "lucide-react";
import { comboFAQs } from "../lib/combo";

export default function ComboFAQs() {
  return <div className="ar-faq-list">{comboFAQs.map(({ q, a }) => <details key={q}>
    <summary>{q}<ChevronDown size={18} aria-hidden="true" /></summary><p>{a}</p>
  </details>)}</div>;
}
