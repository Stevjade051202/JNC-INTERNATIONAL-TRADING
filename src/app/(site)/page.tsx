import Link from "next/link";
import { ArrowRight, ShieldCheck, PackageCheck, Headset, FileText, Truck, Boxes, CheckCircle2 } from "lucide-react";

const benefits = [
  { icon: ShieldCheck, title: "Quality-focused sourcing", text: "Share the product specifications and requirements your organization needs." },
  { icon: PackageCheck, title: "A clear product catalogue", text: "Explore product categories and send inquiries about items of interest." },
  { icon: Headset, title: "Direct inquiry support", text: "Keep product questions and quotation requests in one convenient place." }
];
const categories = [
  { name: "Safety Equipment", desc: "Personal and workplace protection products", icon: ShieldCheck },
  { name: "Rescue Equipment", desc: "Emergency response and preparedness supplies", icon: Truck },
  { name: "Medical Supplies", desc: "Medical and first-aid supply categories", icon: PackageCheck },
  { name: "Industrial Supplies", desc: "Tools, materials and operational essentials", icon: Boxes },
  { name: "Office Supplies", desc: "Everyday workplace and office requirements", icon: FileText }
];

export default function Home() {
  return <>
    <section className="relative overflow-hidden bg-navy text-white">
      <div className="absolute -right-24 -top-40 h-[550px] w-[550px] rounded-full border border-white/10"/>
      <div className="absolute -right-5 top-20 h-[400px] w-[400px] rounded-full border border-white/10"/>
      <div className="container-shell relative grid min-h-[600px] items-center gap-12 py-20 lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <p className="eyebrow !text-gold">Trading · Supply · Business solutions</p>
          <h1 className="mt-6 max-w-2xl text-5xl font-black leading-[1.02] tracking-[-.055em] md:text-7xl">Your trusted partner for <span className="text-gold">quality supplies.</span></h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-slate-300">Discover product categories, share your requirements, and request a quotation through one simple channel.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/products" className="btn-primary">Explore products <ArrowRight size={17}/></Link>
            <Link href="/contact" className="rounded-full border border-white/25 px-6 py-3 text-sm font-bold text-white hover:bg-white/10">Request a quotation</Link>
          </div>
          <div className="mt-12 flex flex-wrap gap-7 border-t border-white/15 pt-6 text-xs font-semibold tracking-wide text-slate-300"><span>PRODUCT DISCOVERY</span><span>QUOTATION REQUESTS</span><span>BUSINESS SUPPORT</span></div>
        </div>
        <div className="relative">
          <div className="absolute -inset-5 rounded-[32px] bg-gold/10 blur-2xl"/>
          <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-br from-[#29415b] to-[#0d1a2a] p-6 shadow-2xl">
            <div className="flex items-center justify-between"><span className="text-xs font-bold tracking-[.2em] text-gold">JNC / SUPPLY DESK</span><span className="rounded-full border border-white/20 px-3 py-1 text-[10px] text-slate-300">BUSINESS INQUIRIES</span></div>
            <div className="my-8 grid grid-cols-2 gap-3">
              <div className="col-span-2 rounded-2xl bg-white/10 p-6"><PackageCheck className="text-gold" size={30}/><p className="mt-8 text-3xl font-black">Your supply list</p><p className="mt-2 text-sm text-slate-300">Tell us what your business needs.</p></div>
              <div className="rounded-2xl bg-white p-5 text-navy"><ShieldCheck className="text-gold"/><p className="mt-5 font-extrabold">Product range</p><p className="mt-1 text-xs text-slate-500">Explore categories</p></div>
              <div className="rounded-2xl bg-gold p-5 text-navy"><FileText/><p className="mt-5 font-extrabold">Get a quote</p><p className="mt-1 text-xs text-navy/70">Send requirements</p></div>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-400"><span>JNC INTERNATIONAL TRADING</span><span>01 — 03</span></div>
          </div>
        </div>
      </div>
    </section>

    <section className="container-shell py-24">
      <div className="max-w-2xl"><p className="eyebrow">Welcome to JNC International Trading</p><h2 className="section-title mt-4">Supply solutions for your business needs.</h2><p className="mt-5 leading-7 text-slate-600">Use this website to learn about the company, explore its product catalogue, and contact the team about your supply requirements.</p></div>
      <div className="mt-12 grid gap-5 md:grid-cols-3">{benefits.map(({icon:Icon,...b})=><div className="card p-7" key={b.title}><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#f8eddb] text-gold"><Icon size={23}/></span><h3 className="mt-6 text-lg font-extrabold text-navy">{b.title}</h3><p className="mt-3 text-sm leading-6 text-slate-500">{b.text}</p></div>)}</div>
    </section>

    <section className="bg-[#eef2f6] py-24">
      <div className="container-shell"><div className="flex flex-wrap items-end justify-between gap-5"><div><p className="eyebrow">Featured product categories</p><h2 className="section-title mt-4">Explore what you need.</h2></div><Link href="/products" className="text-sm font-extrabold text-navy">View all products →</Link></div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{categories.map(({icon:Icon,...c},i)=><Link href="/products" key={c.name} className="group rounded-2xl bg-white p-7 transition hover:-translate-y-1 hover:shadow-soft"><span className="grid h-14 w-14 place-items-center rounded-2xl bg-navy text-gold"><Icon size={25}/></span><p className="mt-8 text-xs font-bold text-gold">0{i+1} / CATEGORY</p><h3 className="mt-2 text-xl font-extrabold text-navy">{c.name}</h3><p className="mt-3 text-sm text-slate-500">{c.desc}</p><span className="mt-7 inline-block text-sm font-bold text-navy">Explore category ↗</span></Link>)}</div>
        <p className="mt-7 text-xs text-slate-500">Product categories are suggested website content. Confirm which categories JNC actually supplies before publishing.</p>
      </div>
    </section>

    <section className="container-shell py-24">
      <div className="grid gap-10 rounded-[28px] bg-white p-8 shadow-soft md:grid-cols-2 md:items-center md:p-12">
        <div><p className="eyebrow">Why choose JNC</p><h2 className="section-title mt-4">A straightforward way to request the supplies you need.</h2><p className="mt-5 leading-7 text-slate-600">Send product details, quantities, and delivery requirements so the team can review your inquiry.</p><Link href="/about" className="mt-7 inline-flex items-center gap-2 text-sm font-extrabold text-navy">Learn about the company <ArrowRight size={16}/></Link></div>
        <ul className="grid gap-4">{["Simple product inquiry process","Quotation request in one place","Clear product and company information","Contact details and location access"].map(x=><li key={x} className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm font-semibold text-slate-700"><CheckCircle2 className="shrink-0 text-gold" size={19}/>{x}</li>)}</ul>
      </div>
    </section>

    <section className="container-shell pb-24"><div className="flex flex-col items-start justify-between gap-8 rounded-[28px] bg-gold p-8 md:flex-row md:items-center md:p-14"><div><p className="text-xs font-black tracking-[.2em] text-navy/65">HAVE A REQUIREMENT?</p><h2 className="mt-3 max-w-xl text-3xl font-black tracking-tight text-navy md:text-4xl">Let's discuss your next supply request.</h2></div><Link href="/contact" className="rounded-full bg-navy px-7 py-4 text-sm font-extrabold text-white">Contact us <ArrowRight className="ml-2 inline" size={16}/></Link></div></section>
  </>;
}
