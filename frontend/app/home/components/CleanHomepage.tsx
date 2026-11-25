import Link from "next/link";
import { ArrowRight, Check, ClipboardList, Droplets, GlassWater, Headphones, House, Layers3, Package, ShoppingCart, Sparkles, Utensils } from "lucide-react";
import ComboImage from "../../components/ComboImage";
import ComboContents from "../../components/ComboContents";
import ComboFAQs from "../../components/ComboFAQs";
import ComboPurchase from "../../components/ComboPurchase";
import { comboContents } from "../../lib/combo";

export default function CleanHomepage() {
  return <main className="ar-home">
    <section className="ar-hero">
      <div className="ar-container ar-hero-grid">
        <div className="ar-hero-copy">
          <span className="ar-eyebrow"><span /> FOUR ESSENTIALS. ONE SIMPLE CHOICE.</span>
          <h1>A cleaner home,<br />made <span className="ar-underline">simple.</span></h1>
          <p>Meet your everyday cleaning combo. Four essentials for your kitchen, glass, bathroom and home — together in one convenient pack.</p>
          <div className="ar-hero-price"><strong>₹299</strong><span>the complete<br />4-product combo</span></div>
          <div className="ar-hero-actions"><Link href="/product" className="ar-button ar-button-yellow"><ShoppingCart size={20} /> Shop the Combo <ArrowRight size={18} /></Link><a href="#inside" className="ar-button ar-button-outline">Explore What’s Inside</a></div>
          <span className="ar-hero-caption">Your daily essentials, all in one place.</span>
        </div>
        <div className="ar-hero-photo"><ComboImage eager /><span className="ar-photo-caption">THE ORIGINAL AR CLEAN COMBO</span></div>
      </div>
    </section>
    <section className="ar-container ar-benefits" aria-label="Why choose the combo">
      {[{ Icon: Layers3, a: "Four everyday", b: "essentials" }, { Icon: Sparkles, a: "A simple daily", b: "routine" }, { Icon: Package, a: "One convenient", b: "combo pack" }, { Icon: Headphones, a: "Help when", b: "you need it" }].map(({ Icon, a, b }) => <div key={a}><Icon size={30} strokeWidth={1.5} /><span>{a}<br />{b}</span></div>)}
    </section>
    <section className="ar-container ar-section" id="inside">
      <div className="ar-section-heading"><span className="ar-eyebrow">GET TO KNOW YOUR COMBO</span><h2>Everything you need.<br className="ar-mobile-break" /> <span className="ar-underline">One pack.</span></h2><p>Four dedicated essentials for the spaces you use every day.</p></div>
      <ComboContents />
      <p className="ar-section-note">Each combo includes one bottle of every product shown. Products are sold together as one pack.</p>
    </section>
    <section className="ar-spaces"><div className="ar-container ar-spaces-grid">
      <div><span className="ar-eyebrow">FOR THE HOME YOU LIVE IN</span><h2>A little care.<br /><span className="ar-underline">Every corner.</span></h2><p>A dedicated essential for each part of your everyday routine.</p></div>
      {[{ Icon: Utensils, title: "In the kitchen", text: "Dish wash liquid for your daily dishwashing routine." }, { Icon: GlassWater, title: "Glass & mirrors", text: "A dedicated glass cleaner in a handy spray bottle." }, { Icon: Droplets, title: "In the bathroom", text: "Toilet cleaner with an angled-neck bottle." }].map(({ Icon, title, text }) => <article key={title}><span className="ar-space-icon"><Icon size={32} strokeWidth={1.4} /></span><h3>{title}</h3><p>{text}</p><Link href="/product#usage">Explore the essentials <ArrowRight size={15} /></Link></article>)}
    </div></section>
    <section className="ar-container ar-section ar-featured" id="combo">
      <Link href="/product" className="ar-featured-photo" aria-label="View AR CLEAN combo details"><ComboImage sizes="(max-width: 760px) 90vw, 34vw" /></Link>
      <div className="ar-featured-copy"><span className="ar-eyebrow">AR CLEAN · THE EVERYDAY COMBO</span><h2>One pack.<br />Four home essentials.</h2><p>A simpler way to bring your everyday cleaning essentials together.</p><ul className="ar-checklist">{comboContents.map(item => <li key={item.name}><Check size={16} /><span>{item.name}<strong>{item.size}</strong></span></li>)}</ul><Link href="/product" className="ar-text-link">View complete product details <ArrowRight size={16} /></Link></div>
      <ComboPurchase />
    </section>
    <section className="ar-container ar-section ar-how"><div className="ar-section-heading"><span className="ar-eyebrow">THREE SIMPLE STEPS</span><h2>From your cart to <span className="ar-underline">your home.</span></h2></div><div className="ar-steps">{[{ Icon: ShoppingCart, title: "01. Choose your combo", text: "Select how many complete packs you need." }, { Icon: ClipboardList, title: "02. Place your order", text: "Review your cart, add your address and check out." }, { Icon: House, title: "03. Make it your routine", text: "Follow the directions on each bottle before use." }].map(({ Icon, title, text }) => <article key={title}><span><Icon size={30} strokeWidth={1.5} /></span><div><h3>{title}</h3><p>{text}</p></div></article>)}</div></section>
    <section className="ar-faq-section"><div className="ar-container ar-faq-grid"><div><span className="ar-eyebrow">A FEW THINGS TO KNOW</span><h2>Good questions.<br /><span className="ar-underline">Clear answers.</span></h2><p>Get to know your combo before you order.</p><Link href="/contact" className="ar-text-link">Ask us anything <ArrowRight size={16} /></Link></div><ComboFAQs /></div></section>
  </main>;
}
