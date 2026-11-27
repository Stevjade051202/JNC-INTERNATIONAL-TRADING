import Link from "next/link";
import { ArrowUpRight, Menu } from "lucide-react";

const links = [["About","/about"],["Products","/products"],["Services","/services"],["Contact","/contact"]];
export default function Header() {
  return <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
    <div className="container-shell flex h-[76px] items-center justify-between">
      <Link href="/" className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-sm font-black tracking-tight text-white">JNC</span>
        <span className="leading-tight"><span className="block text-sm font-extrabold tracking-[.12em] text-navy">JNC INTERNATIONAL</span><span className="text-[10px] font-semibold tracking-[.28em] text-gold">TRADING</span></span>
      </Link>
      <nav className="hidden items-center gap-8 md:flex">{links.map(([label,href])=><Link key={href} href={href} className="text-sm font-semibold text-slate-600 transition hover:text-gold">{label}</Link>)}</nav>
      <Link href="/contact" className="hidden items-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-bold text-navy transition hover:-translate-y-0.5 md:flex">Request a quote <ArrowUpRight size={16}/></Link>
      <Link href="/products" aria-label="Browse products" className="rounded-lg p-2 text-navy md:hidden"><Menu/></Link>
    </div>
  </header>;
}