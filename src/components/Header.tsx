"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useState } from "react";

const links = [["About","/about"],["Products","/products"],["Services","/services"],["Contact","/contact"]];

export default function Header() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
      <div className="container-shell flex h-[76px] items-center justify-between">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 transition-opacity hover:opacity-80">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-sm font-black tracking-tight text-white">JNC</span>
          <span className="leading-tight">
            <span className="block text-sm font-extrabold tracking-[.12em] text-navy">JNC INTERNATIONAL</span>
            <span className="text-[10px] font-semibold tracking-[.28em] text-gold">TRADING</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {links.map(([label, href]) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`relative px-4 py-2 text-sm font-semibold transition-colors duration-200
                  ${active ? "text-navy" : "text-slate-500 hover:text-navy"}
                  group`}
              >
                {label}
                {/* animated underline */}
                <span
                  className={`absolute bottom-0 left-4 right-4 h-0.5 rounded-full bg-gold transition-all duration-300
                    ${active ? "opacity-100 scale-x-100" : "opacity-0 scale-x-0 group-hover:opacity-100 group-hover:scale-x-100"}
                  `}
                  style={{ transformOrigin: "left" }}
                />
              </Link>
            );
          })}
        </nav>

        {/* CTA */}
        <Link
          href="/contact"
          className="hidden items-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-bold text-navy transition duration-200 hover:-translate-y-0.5 hover:shadow-md md:flex"
        >
          Request a quote <ArrowUpRight size={16} />
        </Link>

        {/* Mobile burger */}
        <button
          onClick={() => setMobileOpen(o => !o)}
          className="rounded-lg p-2 text-navy transition hover:bg-slate-100 md:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out md:hidden ${
          mobileOpen ? "max-h-72 border-t border-slate-100" : "max-h-0"
        }`}
      >
        <nav className="flex flex-col bg-white px-5 py-3">
          {links.map(([label, href], i) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                style={{ transitionDelay: mobileOpen ? `${i * 50}ms` : "0ms" }}
                className={`flex items-center border-b border-slate-50 py-3.5 text-sm font-semibold transition-all duration-300
                  ${mobileOpen ? "translate-x-0 opacity-100" : "-translate-x-3 opacity-0"}
                  ${active ? "text-navy" : "text-slate-500"}
                `}
              >
                {active && <span className="mr-2 h-1.5 w-1.5 rounded-full bg-gold" />}
                {label}
              </Link>
            );
          })}
          <Link
            href="/contact"
            onClick={() => setMobileOpen(false)}
            className="mb-2 mt-3 flex items-center justify-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-bold text-navy"
          >
            Request a quote <ArrowUpRight size={16} />
          </Link>
        </nav>
      </div>
    </header>
  );
}
