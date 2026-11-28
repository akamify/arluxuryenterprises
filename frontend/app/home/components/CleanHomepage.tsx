import Link from "next/link";
import ComboPrice from "../../components/ComboPrice";
import { ArrowRight, Check, ClipboardList, Headphones, House, Layers3, Package, ShoppingCart, Sparkles } from "lucide-react";
import ComboImage from "../../components/ComboImage";
import ComboContents from "../../components/ComboContents";
import FAQSection from "../../components/FAQSection";
import UseCaseSection from "../../components/UseCaseSection";
import ComboPurchase from "../../components/ComboPurchase";
import HeroImage from "../../components/HeroImage";
import { comboContents } from "../../lib/combo";

export default function CleanHomepage() {
  return <main className="ar-home">
    <section className="ar-hero" aria-labelledby="home-hero-title">
      <div className="ar-container ar-hero-grid">
        <div className="ar-hero-copy">
          <span className="ar-eyebrow"><span /> FOUR ESSENTIALS. ONE SIMPLE CHOICE.</span>
          <h1 id="home-hero-title">A cleaner home,<br />made <span className="ar-underline">simple.</span></h1>
          <p>A complete home cleaning combo with four everyday essentials for your kitchen, glass, bathroom and general cleaning.</p>
          <div className="ar-hero-price"><strong><ComboPrice /></strong><span>the complete<br />4-product combo</span></div>
          <div className="ar-hero-actions"><Link href="/product" className="ar-button ar-button-navy"><ShoppingCart size={20} /> Shop the Combo <ArrowRight size={18} /></Link><a href="#inside" className="ar-button ar-button-outline">Explore What’s Inside</a></div>
          <span className="ar-hero-caption">Your daily essentials, all in one place.</span>
        </div>
      </div>
      <HeroImage />
    </section>
    <section className="ar-container ar-benefits" aria-label="Why choose the combo">
      {[{ Icon: Layers3, a: "Four everyday", b: "essentials" }, { Icon: Sparkles, a: "A simple daily", b: "routine" }, { Icon: Package, a: "One convenient", b: "combo pack" }, { Icon: Headphones, a: "Help when", b: "you need it" }].map(({ Icon, a, b }) => <div key={a}><Icon size={30} strokeWidth={1.5} /><span>{a}<br />{b}</span></div>)}
    </section>
    <section className="ar-container ar-section" id="inside">
      <div className="ar-section-heading"><span className="ar-eyebrow">GET TO KNOW YOUR COMBO</span><h2>Everything you need.<br className="ar-mobile-break" /> <span className="ar-underline">One pack.</span></h2><p>Four dedicated essentials for the spaces you use every day.</p></div>
      <ComboContents />
      <p className="ar-section-note">Each combo includes one bottle of every product shown. Products are sold together as one pack.</p>
    </section>
    <UseCaseSection />
    <section className="ar-container ar-section ar-featured" id="combo">
      <Link href="/product" className="ar-featured-photo" aria-label="View AR CLEAN combo details"><ComboImage sizes="(max-width: 760px) 90vw, 34vw" /></Link>
      <div className="ar-featured-copy"><span className="ar-eyebrow">AR CLEAN · THE EVERYDAY COMBO</span><h2>One pack.<br />Four home essentials.</h2><p>A simpler way to bring your everyday cleaning essentials together.</p><ul className="ar-checklist">{comboContents.map(item => <li key={item.name}><Check size={16} /><span>{item.name}<strong>{item.size}</strong></span></li>)}</ul><Link href="/product" className="ar-text-link">View complete product details <ArrowRight size={16} /></Link></div>
      <ComboPurchase />
    </section>
    <section className="ar-container ar-section ar-how"><div className="ar-section-heading"><span className="ar-eyebrow">THREE SIMPLE STEPS</span><h2>From your cart to <span className="ar-underline">your home.</span></h2></div><div className="ar-steps">{[{ Icon: ShoppingCart, title: "01. Choose your combo", text: "Select how many complete packs you need." }, { Icon: ClipboardList, title: "02. Place your order", text: "Review your cart, add your address and check out." }, { Icon: House, title: "03. Make it your routine", text: "Follow the directions on each bottle before use." }].map(({ Icon, title, text }) => <article key={title}><span><Icon size={30} strokeWidth={1.5} /></span><div><h3>{title}</h3><p>{text}</p></div></article>)}</div></section>
    <FAQSection />
  </main>;
}
