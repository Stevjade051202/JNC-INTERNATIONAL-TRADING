import Link from "next/link";
export default function Footer() {
  return <footer className="bg-[#101f31] text-white"><div className="container-shell grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
    <div><div className="text-lg font-black tracking-[.14em]">JNC INTERNATIONAL</div><div className="mt-1 text-xs font-bold tracking-[.35em] text-gold">TRADING</div><p className="mt-5 max-w-sm text-sm leading-7 text-slate-300">A business-to-business trading and supply website. Contact the team to discuss product requirements and quotations.</p></div>
    <div><h3 className="font-bold">Explore</h3><div className="mt-4 grid gap-3 text-sm text-slate-300"><Link href="/about">About us</Link><Link href="/products">Products</Link><Link href="/services">Services</Link></div></div>
    <div><h3 className="font-bold">Get in touch</h3><p className="mt-4 text-sm leading-7 text-slate-300">Use the contact form to send a product inquiry or request a quotation.</p><Link className="mt-3 inline-block text-sm font-bold text-gold" href="/contact">Contact JNC →</Link></div>
    </div><div className="border-t border-white/10 py-5 text-center text-xs text-slate-400">© {new Date().getFullYear()} JNC International Trading. Company details to be verified before launch.</div></footer>;
}