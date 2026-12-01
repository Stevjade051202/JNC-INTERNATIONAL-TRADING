"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard, Package, Tag, Award,
  Warehouse, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, SlidersHorizontal, History, AlertTriangle,
  ShoppingCart, FileText, Users, Receipt, CreditCard,
  Truck as TruckIcon, MapPin,
  BarChart2, TrendingUp, ShoppingBag, DollarSign,
  UserCog, Shield, ScrollText,
  Bell, Building2, Settings, User,
  ChevronDown, ChevronRight, X, Menu,
} from "lucide-react";

type NavItem = { label: string; href?: string; icon: any; children?: NavItem[] };

const NAV: { section: string; items: NavItem[] }[] = [
  {
    section: "MAIN",
    items: [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard }],
  },
  {
    section: "PRODUCT MANAGEMENT",
    items: [
      { label: "Products",   href: "/admin/products",   icon: Package },
      { label: "Categories", href: "/admin/categories", icon: Tag },
      { label: "Brands",     href: "/admin/brands",     icon: Award },
    ],
  },
  {
    section: "INVENTORY",
    items: [
      { label: "Overview",       href: "/admin/inventory",             icon: Warehouse },
      { label: "Stock In",       href: "/admin/inventory/stock-in",    icon: ArrowDownToLine },
      { label: "Stock Out",      href: "/admin/inventory/stock-out",   icon: ArrowUpFromLine },
      { label: "Adjustments",    href: "/admin/inventory/adjustments", icon: SlidersHorizontal },
      { label: "History",        href: "/admin/inventory/history",     icon: History },
      { label: "Low Stock",      href: "/admin/inventory/low-stock",   icon: AlertTriangle },
    ],
  },
  {
    section: "SALES",
    items: [
      { label: "Orders",     href: "/admin/orders",     icon: ShoppingCart },
      { label: "Quotations", href: "/admin/quotations", icon: FileText },
      { label: "Customers",  href: "/admin/customers",  icon: Users },
      { label: "Invoices",   href: "/admin/invoices",   icon: Receipt },
      { label: "Payments",   href: "/admin/payments",   icon: CreditCard },
    ],
  },
  {
    section: "PURCHASING",
    items: [
      { label: "Suppliers",        href: "/admin/suppliers",        icon: ShoppingBag },
      { label: "Purchase Orders",  href: "/admin/purchase-orders",  icon: FileText },
    ],
  },
  {
    section: "LOGISTICS",
    items: [
      { label: "Deliveries", href: "/admin/deliveries", icon: TruckIcon },
    ],
  },
  {
    section: "ANALYTICS",
    items: [
      { label: "Sales Report",     href: "/admin/reports/sales",     icon: TrendingUp },
      { label: "Inventory Report", href: "/admin/reports/inventory", icon: BarChart2 },
      { label: "Financial Report", href: "/admin/reports/financial", icon: DollarSign },
    ],
  },
  {
    section: "ADMINISTRATION",
    items: [
      { label: "Employees",     href: "/admin/employees",     icon: UserCog },
      { label: "Activity Logs", href: "/admin/activity-logs", icon: ScrollText },
    ],
  },
  {
    section: "SYSTEM",
    items: [
      { label: "Notifications", href: "/admin/notifications",    icon: Bell },
      { label: "Company",       href: "/admin/settings/company", icon: Building2 },
      { label: "My Profile",    href: "/admin/settings/profile", icon: User },
    ],
  },
];

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  return (
    <>
      {/* Overlay (mobile) */}
      {open && (
        <div className="fixed inset-0 z-40 bg-slate-900/60 lg:hidden" onClick={onClose} />
      )}

      <aside className={`
        fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#0f172a] transition-transform duration-300
        lg:static lg:translate-x-0
        ${open ? "translate-x-0" : "-translate-x-full"}
      `}>
        {/* Logo */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-[10px] font-black tracking-[.25em] text-amber-400">JNC INTERNATIONAL</p>
            <p className="text-[9px] font-bold tracking-[.3em] text-slate-500">ADMIN SYSTEM</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-white/10 lg:hidden">
            <X size={16} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 text-sm">
          {NAV.map(group => (
            <div key={group.section} className="mb-4">
              <p className="mb-1 px-3 text-[9px] font-black tracking-[.2em] text-slate-600">{group.section}</p>
              {group.items.map(item => {
                const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href ?? "___"));
                return (
                  <Link
                    key={item.href}
                    href={item.href ?? "#"}
                    onClick={onClose}
                    className={`mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium transition-colors
                      ${active
                        ? "bg-amber-400 text-slate-900"
                        : "text-slate-400 hover:bg-white/8 hover:text-white"
                      }`}
                  >
                    <item.icon size={15} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
