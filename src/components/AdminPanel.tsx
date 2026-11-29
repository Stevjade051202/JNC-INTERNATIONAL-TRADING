"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Product, Inquiry } from "@/lib/types";
import {
  LayoutDashboard, Package, MessageSquare, FileText,
  LogOut, Plus, Trash2, Download, ChevronRight, X,
  CheckCircle2, AlertCircle, ShoppingBag, Mail,
} from "lucide-react";
import { jsPDF } from "jspdf";

const STATUSES = [
  { value: "new",        label: "New",               color: "bg-blue-100 text-blue-800" },
  { value: "reviewing",  label: "Reviewing",          color: "bg-yellow-100 text-yellow-800" },
  { value: "quoted",     label: "Quotation Sent",     color: "bg-purple-100 text-purple-800" },
  { value: "confirmed",  label: "Confirmed",          color: "bg-green-100 text-green-800" },
  { value: "processing", label: "Processing",         color: "bg-orange-100 text-orange-800" },
  { value: "ready",      label: "Ready for Delivery", color: "bg-teal-100 text-teal-800" },
  { value: "completed",  label: "Completed",          color: "bg-slate-100 text-slate-700" },
  { value: "cancelled",  label: "Cancelled",          color: "bg-red-100 text-red-700" },
];

function StatusBadge({ status }: { status: string }) {
  const s = STATUSES.find(x => x.value === status);
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${s?.color ?? "bg-slate-100 text-slate-600"}`}>
      {s?.label ?? status}
    </span>
  );
}

function InquiryTable({
  rows, onSelect, onStatus,
}: {
  rows: Inquiry[];
  onSelect: (i: Inquiry) => void;
  onStatus: (id: string, status: string) => void;
}) {
  if (!rows.length) return <p className="p-8 text-center text-sm text-slate-400">No entries yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[700px] text-sm">
        <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-400">
          <tr>
            {["Customer", "Details", "Date", "Status", "Action"].map(h => (
              <th key={h} className="px-5 py-3 text-left">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(i => (
            <tr
              key={i.id}
              className="cursor-pointer border-t border-slate-50 hover:bg-slate-50"
              onClick={() => onSelect(i)}
            >
              <td className="px-5 py-4">
                <p className="font-bold text-slate-800">{i.customer_name}</p>
                <p className="text-xs text-slate-400">{i.email}</p>
                {i.company_name && <p className="text-xs text-slate-400">{i.company_name}</p>}
              </td>
              <td className="px-5 py-4 text-slate-500">
                {Array.isArray((i as any).items) && (i as any).items.length ? (
                  <ul className="space-y-0.5">
                    {(i as any).items.slice(0, 2).map((item: any, idx: number) => (
                      <li key={idx} className="text-xs">{item.product_name} × {item.quantity}</li>
                    ))}
                    {(i as any).items.length > 2 && (
                      <li className="text-xs text-slate-400">+{(i as any).items.length - 2} more</li>
                    )}
                  </ul>
                ) : (
                  <p className="max-w-[200px] truncate text-xs text-slate-500">{i.message ?? "—"}</p>
                )}
              </td>
              <td className="px-5 py-4 text-xs text-slate-400">
                {new Date(i.created_at).toLocaleDateString()}
              </td>
              <td className="px-5 py-4">
                <StatusBadge status={i.status} />
              </td>
              <td className="px-5 py-4" onClick={e => e.stopPropagation()}>
                <select
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  value={i.status}
                  onChange={e => onStatus(i.id, e.target.value)}
                >
                  {STATUSES.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Tab = "Overview" | "Quote Requests" | "Contact Inquiries" | "Products" | "Quotations";

export default function AdminPanel() {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [tab, setTab] = useState<Tab>("Overview");
  const [notice, setNotice] = useState<{ msg: string; ok: boolean } | null>(null);
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Product form
  const [pName, setPName] = useState("");
  const [pCategory, setPCategory] = useState("General Supplies");
  const [pDescription, setPDescription] = useState("");
  const [pSku, setPSku] = useState("");
  const [pUnit, setPUnit] = useState("unit");

  // Quotation form
  const [quoteTo, setQuoteTo] = useState("");
  const [quoteEmail, setQuoteEmail] = useState("");
  const [quoteItems, setQuoteItems] = useState([{ description: "", qty: "1", price: "0" }]);

  const db = createClient();
  const router = useRouter();

  async function load() {
    const { data: { user } } = await db.auth.getUser();
    if (!user) { router.replace("/admin/login"); return; }
    setUser(user.email ?? "Administrator");
    const [p, i] = await Promise.all([
      db.from("products").select("*").order("created_at", { ascending: false }),
      db.from("inquiries").select("*").order("created_at", { ascending: false }),
    ]);
    setProducts((p.data ?? []) as Product[]);
    setInquiries((i.data ?? []) as Inquiry[]);
    setReady(true);
  }

  useEffect(() => { load(); }, []);

  function notify(msg: string, ok = true) {
    setNotice({ msg, ok });
    setTimeout(() => setNotice(null), 4000);
  }

  async function signout() {
    await db.auth.signOut();
    router.push("/admin/login");
  }

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    const slug = pName.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const { error } = await db.from("products").insert({
      name: pName, slug, category: pCategory, description: pDescription,
      sku: pSku || null, is_active: true, unit: pUnit, stock_quantity: 0,
    });
    if (error) { notify(error.message, false); return; }
    setPName(""); setPDescription(""); setPSku("");
    notify("Product added successfully.");
    load();
  }

  async function removeProduct(id: string) {
    if (!confirm("Delete this product? This cannot be undone.")) return;
    const { error } = await db.from("products").delete().eq("id", id);
    if (error) { notify(error.message, false); return; }
    notify("Product deleted.");
    load();
  }

  async function setStatus(id: string, status: string) {
    const { error } = await db.from("inquiries").update({ status }).eq("id", id);
    if (error) { notify(error.message, false); return; }
    notify("Status updated.");
    setInquiries(old => old.map(i => i.id === id ? { ...i, status } : i));
    if (selectedInquiry?.id === id) setSelectedInquiry(prev => prev ? { ...prev, status } : prev);
  }

  function addQuoteItem() {
    setQuoteItems(old => [...old, { description: "", qty: "1", price: "0" }]);
  }

  function updateQuoteItem(index: number, field: string, value: string) {
    setQuoteItems(old => old.map((item, i) => i === index ? { ...item, [field]: value } : item));
  }

  function removeQuoteItem(index: number) {
    setQuoteItems(old => old.filter((_, i) => i !== index));
  }

  function downloadQuote() {
    const doc = new jsPDF();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 40, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont(undefined, "bold");
    doc.text("JNC INTERNATIONAL TRADING", 18, 18);
    doc.setFontSize(10);
    doc.setFont(undefined, "normal");
    doc.setTextColor(212, 163, 61);
    doc.text("QUOTATION — DRAFT", 18, 28);
    doc.setTextColor(200, 200, 200);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 150, 28);
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(11);
    doc.setFont(undefined, "bold");
    doc.text("Prepared for:", 18, 55);
    doc.setFont(undefined, "normal");
    doc.text(quoteTo || "Customer", 18, 63);
    doc.text(quoteEmail || "", 18, 71);
    doc.setFillColor(241, 245, 249);
    doc.rect(14, 82, 182, 10, "F");
    doc.setFont(undefined, "bold");
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text("DESCRIPTION", 18, 89);
    doc.text("QTY", 128, 89);
    doc.text("UNIT PRICE", 148, 89);
    doc.text("AMOUNT", 178, 89);
    let y = 100;
    let grandTotal = 0;
    doc.setFont(undefined, "normal");
    doc.setFontSize(10);
    doc.setTextColor(30, 30, 30);
    quoteItems.forEach((item, i) => {
      const qty = Number(item.qty || 0);
      const price = Number(item.price || 0);
      const amount = qty * price;
      grandTotal += amount;
      if (i % 2 === 0) { doc.setFillColor(249, 250, 251); doc.rect(14, y - 6, 182, 12, "F"); }
      doc.text(item.description || "Item", 18, y);
      doc.text(String(qty), 128, y);
      doc.text(`PHP ${price.toFixed(2)}`, 148, y);
      doc.text(`PHP ${amount.toFixed(2)}`, 178, y);
      y += 14;
    });
    doc.setFillColor(15, 23, 42);
    doc.rect(14, y, 182, 14, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont(undefined, "bold");
    doc.setFontSize(11);
    doc.text("TOTAL", 18, y + 9);
    doc.text(`PHP ${grandTotal.toFixed(2)}`, 148, y + 9);
    doc.setTextColor(150, 150, 150);
    doc.setFont(undefined, "normal");
    doc.setFontSize(8);
    doc.text("Draft quotation only. Confirm prices, taxes, terms, and availability before sending.", 18, y + 26);
    doc.save("JNC-draft-quotation.pdf");
  }

  function fillQuoteFrom(inquiry: Inquiry) {
    setQuoteTo(inquiry.customer_name);
    setQuoteEmail(inquiry.email);
    const items = (inquiry as any).items;
    if (Array.isArray(items) && items.length) {
      setQuoteItems(items.map((item: any) => ({
        description: `${item.product_name} (${item.category})`,
        qty: String(item.quantity),
        price: "0",
      })));
    } else if (inquiry.message) {
      setQuoteItems([{ description: inquiry.message, qty: "1", price: "0" }]);
    }
    setTab("Quotations");
    setDrawerOpen(false);
  }

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-900">
        <p className="text-sm text-slate-400">Loading admin dashboard...</p>
      </div>
    );
  }

  // Split inquiries into two groups
  const quoteRequests = inquiries.filter(i => Array.isArray((i as any).items) && (i as any).items.length > 0);
  const contactInquiries = inquiries.filter(i => !Array.isArray((i as any).items) || (i as any).items.length === 0);
  const newQuotes = quoteRequests.filter(i => i.status === "new").length;
  const newContacts = contactInquiries.filter(i => i.status === "new").length;
  const totalNew = newQuotes + newContacts;

  const NAV: { label: Tab; icon: any; badge?: number }[] = [
    { label: "Overview",          icon: LayoutDashboard },
    { label: "Quote Requests",    icon: ShoppingBag,    badge: newQuotes },
    { label: "Contact Inquiries", icon: Mail,           badge: newContacts },
    { label: "Products",          icon: Package },
    { label: "Quotations",        icon: FileText },
  ];

  return (
    <div className="flex min-h-screen bg-slate-100">

      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-900 lg:flex">
        <div className="border-b border-slate-800 px-5 py-6">
          <p className="text-[10px] font-extrabold tracking-[.25em] text-amber-400">JNC INTERNATIONAL</p>
          <p className="mt-0.5 text-xs font-bold tracking-[.35em] text-slate-500">ADMIN DASHBOARD</p>
        </div>
        <nav className="flex-1 px-3 py-4">
          {NAV.map(({ label, icon: Icon, badge }) => (
            <button
              key={label}
              onClick={() => setTab(label)}
              className={`mb-1 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                tab === label ? "bg-amber-400 text-slate-900" : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon size={17} />
              {label}
              {!!badge && (
                <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="border-t border-slate-800 p-4">
          <p className="truncate text-xs text-slate-500">{user}</p>
          <button
            onClick={signout}
            className="mt-3 flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">

        {/* Top bar */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
          <div>
            <h1 className="text-lg font-black text-slate-800">{tab}</h1>
            <p className="text-xs text-slate-400">JNC International Trading</p>
          </div>
          <div className="flex items-center gap-3">
            {totalNew > 0 && (
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                {totalNew} new
              </span>
            )}
            <button
              onClick={signout}
              className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              <LogOut size={15} /> Sign out
            </button>
          </div>
        </header>

        {notice && (
          <div className={`mx-6 mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${notice.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
            {notice.msg}
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-6">

          {/* OVERVIEW */}
          {tab === "Overview" && (
            <div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Products",         value: products.length,                                    icon: Package,      color: "bg-blue-50 text-blue-600" },
                  { label: "Quote requests",   value: quoteRequests.length,                               icon: ShoppingBag,  color: "bg-amber-50 text-amber-600" },
                  { label: "Contact inquiries",value: contactInquiries.length,                            icon: Mail,         color: "bg-purple-50 text-purple-600" },
                  { label: "Completed",        value: inquiries.filter(i=>i.status==="completed").length, icon: CheckCircle2, color: "bg-green-50 text-green-600" },
                ].map(({ label, value, icon: Icon, color }) => (
                  <div key={label} className="rounded-2xl bg-white p-6 shadow-sm">
                    <div className={`inline-grid h-11 w-11 place-items-center rounded-xl ${color}`}>
                      <Icon size={22} />
                    </div>
                    <p className="mt-4 text-sm text-slate-500">{label}</p>
                    <p className="mt-1 text-4xl font-black text-slate-800">{value}</p>
                  </div>
                ))}
              </div>

              {/* Recent quote requests */}
              <div className="mt-6 rounded-2xl bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                  <div className="flex items-center gap-2">
                    <ShoppingBag size={16} className="text-amber-500" />
                    <h2 className="font-extrabold text-slate-800">Recent quote requests</h2>
                  </div>
                  <button onClick={() => setTab("Quote Requests")} className="text-xs font-bold text-amber-600 hover:underline">View all</button>
                </div>
                {quoteRequests.slice(0, 4).map(i => (
                  <button key={i.id} onClick={() => { setSelectedInquiry(i); setDrawerOpen(true); }}
                    className="flex w-full items-center justify-between border-b border-slate-50 px-6 py-4 text-left last:border-0 hover:bg-slate-50">
                    <div>
                      <p className="font-bold text-slate-800">{i.customer_name}</p>
                      <p className="text-xs text-slate-400">{(i as any).items?.length} item(s) · {i.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={i.status} />
                      <ChevronRight size={16} className="text-slate-400" />
                    </div>
                  </button>
                ))}
                {!quoteRequests.length && <p className="p-6 text-sm text-slate-400">No quote requests yet.</p>}
              </div>

              {/* Recent contact inquiries */}
              <div className="mt-4 rounded-2xl bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                  <div className="flex items-center gap-2">
                    <Mail size={16} className="text-purple-500" />
                    <h2 className="font-extrabold text-slate-800">Recent contact inquiries</h2>
                  </div>
                  <button onClick={() => setTab("Contact Inquiries")} className="text-xs font-bold text-amber-600 hover:underline">View all</button>
                </div>
                {contactInquiries.slice(0, 4).map(i => (
                  <button key={i.id} onClick={() => { setSelectedInquiry(i); setDrawerOpen(true); }}
                    className="flex w-full items-center justify-between border-b border-slate-50 px-6 py-4 text-left last:border-0 hover:bg-slate-50">
                    <div>
                      <p className="font-bold text-slate-800">{i.customer_name}</p>
                      <p className="max-w-sm truncate text-xs text-slate-400">{i.message ?? i.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={i.status} />
                      <ChevronRight size={16} className="text-slate-400" />
                    </div>
                  </button>
                ))}
                {!contactInquiries.length && <p className="p-6 text-sm text-slate-400">No contact inquiries yet.</p>}
              </div>
            </div>
          )}

          {/* QUOTE REQUESTS */}
          {tab === "Quote Requests" && (
            <div className="rounded-2xl bg-white shadow-sm">
              <div className="border-b border-slate-100 px-6 py-4">
                <div className="flex items-center gap-2">
                  <ShoppingBag size={16} className="text-amber-500" />
                  <h2 className="font-extrabold text-slate-800">Quote requests</h2>
                </div>
                <p className="mt-1 text-xs text-slate-400">Submitted from the product catalogue — includes specific items and quantities</p>
              </div>
              <InquiryTable rows={quoteRequests} onSelect={i => { setSelectedInquiry(i); setDrawerOpen(true); }} onStatus={setStatus} />
            </div>
          )}

          {/* CONTACT INQUIRIES */}
          {tab === "Contact Inquiries" && (
            <div className="rounded-2xl bg-white shadow-sm">
              <div className="border-b border-slate-100 px-6 py-4">
                <div className="flex items-center gap-2">
                  <Mail size={16} className="text-purple-500" />
                  <h2 className="font-extrabold text-slate-800">Contact inquiries</h2>
                </div>
                <p className="mt-1 text-xs text-slate-400">Submitted from the Contact page — general messages and product questions</p>
              </div>
              <InquiryTable rows={contactInquiries} onSelect={i => { setSelectedInquiry(i); setDrawerOpen(true); }} onStatus={setStatus} />
            </div>
          )}

          {/* PRODUCTS */}
          {tab === "Products" && (
            <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
              <form onSubmit={addProduct} className="rounded-2xl bg-white p-6 shadow-sm">
                <h2 className="font-extrabold text-slate-800">Add new product</h2>
                <div className="mt-4 grid gap-3">
                  {[
                    { label: "Product name *", value: pName, set: setPName, placeholder: "e.g. Safety Helmet", required: true },
                    { label: "Category *",     value: pCategory, set: setPCategory, placeholder: "e.g. Safety & Protection", required: true },
                    { label: "SKU",            value: pSku, set: setPSku, placeholder: "e.g. JNC-001" },
                    { label: "Unit",           value: pUnit, set: setPUnit, placeholder: "e.g. unit, set, kit, lot" },
                  ].map(f => (
                    <div key={f.label}>
                      <label className="block text-xs font-bold text-slate-500 mb-1">{f.label}</label>
                      <input
                        className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                        placeholder={f.placeholder} value={f.value}
                        onChange={e => f.set(e.target.value)} required={f.required}
                      />
                    </div>
                  ))}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">Description</label>
                    <textarea
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                      rows={3} placeholder="Short product description"
                      value={pDescription} onChange={e => setPDescription(e.target.value)}
                    />
                  </div>
                  <button className="flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-900 hover:bg-amber-500">
                    <Plus size={16} /> Add product
                  </button>
                </div>
              </form>
              <div className="rounded-2xl bg-white shadow-sm overflow-hidden">
                <div className="border-b border-slate-100 px-6 py-4">
                  <h2 className="font-extrabold text-slate-800">Product listings</h2>
                  <p className="text-xs text-slate-400">{products.length} products</p>
                </div>
                {products.map(p => (
                  <div key={p.id} className="flex items-center justify-between gap-4 border-b border-slate-50 px-6 py-4 last:border-0">
                    <div className="flex items-center gap-4">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-400">
                        <Package size={18} />
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">{p.name}</p>
                        <p className="text-xs text-slate-400">{p.category} · {p.sku ?? "No SKU"} · {p.unit}</p>
                        {p.description && <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">{p.description}</p>}
                      </div>
                    </div>
                    <button onClick={() => removeProduct(p.id)} className="shrink-0 rounded-xl p-2 text-red-500 hover:bg-red-50" aria-label="Delete">
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
                {!products.length && <p className="p-8 text-center text-sm text-slate-400">No products added yet.</p>}
              </div>
            </div>
          )}

          {/* QUOTATIONS */}
          {tab === "Quotations" && (
            <div className="mx-auto max-w-2xl">
              <div className="rounded-2xl bg-white p-8 shadow-sm">
                <h2 className="text-xl font-extrabold text-slate-800">Draft quotation generator</h2>
                <p className="mt-1 text-sm text-slate-400">Build a line-item quote and download as PDF.</p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">Customer name</label>
                    <input className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                      value={quoteTo} onChange={e => setQuoteTo(e.target.value)} placeholder="Customer or company name" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">Customer email</label>
                    <input className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                      value={quoteEmail} onChange={e => setQuoteEmail(e.target.value)} placeholder="customer@example.com" />
                  </div>
                </div>
                <div className="mt-6">
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-500">Line items</label>
                    <button onClick={addQuoteItem} className="flex items-center gap-1 text-xs font-bold text-amber-600 hover:underline">
                      <Plus size={13} /> Add item
                    </button>
                  </div>
                  <div className="space-y-3">
                    {quoteItems.map((item, i) => (
                      <div key={i} className="flex gap-2">
                        <input className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                          placeholder="Description" value={item.description} onChange={e => updateQuoteItem(i, "description", e.target.value)} />
                        <input className="w-16 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                          type="number" min="1" placeholder="Qty" value={item.qty} onChange={e => updateQuoteItem(i, "qty", e.target.value)} />
                        <input className="w-28 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                          type="number" min="0" step="0.01" placeholder="Unit price" value={item.price} onChange={e => updateQuoteItem(i, "price", e.target.value)} />
                        {quoteItems.length > 1 && (
                          <button onClick={() => removeQuoteItem(i)} className="rounded-xl p-2 text-red-500 hover:bg-red-50"><Trash2 size={16} /></button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
                  {quoteItems.map((item, i) => {
                    const amt = Number(item.qty || 0) * Number(item.price || 0);
                    return amt > 0 ? (
                      <div key={i} className="flex justify-between text-slate-600">
                        <span>{item.description || `Item ${i + 1}`}</span>
                        <span>PHP {amt.toFixed(2)}</span>
                      </div>
                    ) : null;
                  })}
                  <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 font-extrabold text-slate-800">
                    <span>Total</span>
                    <span>PHP {quoteItems.reduce((s, item) => s + Number(item.qty||0)*Number(item.price||0), 0).toFixed(2)}</span>
                  </div>
                </div>
                <button onClick={downloadQuote}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-bold text-white hover:bg-slate-700">
                  <Download size={16} /> Download PDF quotation
                </button>
              </div>

              {/* Fill from inquiry */}
              {inquiries.length > 0 && (
                <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
                  <h3 className="font-extrabold text-slate-800">Fill from inquiry</h3>
                  <p className="mt-1 text-xs text-slate-400">Auto-populate the form from a submitted inquiry.</p>
                  <div className="mt-4 space-y-2">
                    {inquiries.filter(i => ["new","reviewing","quoted"].includes(i.status)).slice(0, 6).map(i => (
                      <button key={i.id} onClick={() => fillQuoteFrom(i)}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-100 p-3 text-left hover:border-amber-300 hover:bg-amber-50">
                        <div>
                          <p className="text-sm font-bold text-slate-800">{i.customer_name}</p>
                          <p className="text-xs text-slate-400">{i.email}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {Array.isArray((i as any).items) && (i as any).items.length
                            ? <span className="text-xs text-slate-400"><ShoppingBag size={12} className="inline mr-1"/>{(i as any).items.length} item(s)</span>
                            : <span className="text-xs text-slate-400"><Mail size={12} className="inline mr-1"/>Contact</span>
                          }
                          <StatusBadge status={i.status} />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Detail drawer */}
      {drawerOpen && selectedInquiry && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40" onClick={() => setDrawerOpen(false)}>
          <aside className="h-full w-full max-w-md overflow-y-auto bg-white shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div className="flex items-center gap-2">
                {Array.isArray((selectedInquiry as any).items) && (selectedInquiry as any).items.length
                  ? <ShoppingBag size={16} className="text-amber-500" />
                  : <Mail size={16} className="text-purple-500" />
                }
                <h2 className="font-extrabold text-slate-800">
                  {Array.isArray((selectedInquiry as any).items) && (selectedInquiry as any).items.length ? "Quote Request" : "Contact Inquiry"}
                </h2>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="rounded-full p-2 hover:bg-slate-100"><X size={18} /></button>
            </div>

            <div className="space-y-4 p-5">
              {/* Status */}
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
                <span className="text-sm font-semibold text-slate-600">Status</span>
                <select
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  value={selectedInquiry.status}
                  onChange={e => setStatus(selectedInquiry.id, e.target.value)}
                >
                  {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>

              {/* Customer */}
              <div className="rounded-xl border border-slate-100 p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Customer</p>
                <p className="font-extrabold text-slate-800">{selectedInquiry.customer_name}</p>
                {selectedInquiry.company_name && <p className="text-sm text-slate-500">{selectedInquiry.company_name}</p>}
                <p className="mt-2 text-sm text-slate-600">{selectedInquiry.email}</p>
                {selectedInquiry.phone && <p className="text-sm text-slate-600">{selectedInquiry.phone}</p>}
                {selectedInquiry.delivery_location && <p className="text-sm text-slate-600">📍 {selectedInquiry.delivery_location}</p>}
              </div>

              {/* Items (quote requests) */}
              {Array.isArray((selectedInquiry as any).items) && (selectedInquiry as any).items.length > 0 && (
                <div className="rounded-xl border border-slate-100 p-4">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Items requested</p>
                  <div className="space-y-2">
                    {(selectedInquiry as any).items.map((item: any, i: number) => (
                      <div key={i} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                        <div>
                          <p className="text-sm font-bold text-slate-800">{item.product_name}</p>
                          <p className="text-xs text-slate-400">{item.category}</p>
                        </div>
                        <span className="text-sm font-bold text-slate-700">{item.quantity} {item.unit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Message */}
              {selectedInquiry.message && (
                <div className="rounded-xl border border-slate-100 p-4">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Message</p>
                  <p className="whitespace-pre-line text-sm text-slate-600">{selectedInquiry.message}</p>
                </div>
              )}

              {/* Meta */}
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-400">Ref: <span className="font-bold text-slate-700">{selectedInquiry.id.slice(0,8).toUpperCase()}</span></p>
                <p className="text-xs text-slate-400">Submitted: {new Date(selectedInquiry.created_at).toLocaleString()}</p>
              </div>

              <button onClick={() => fillQuoteFrom(selectedInquiry)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-900 hover:bg-amber-500">
                <FileText size={16} /> Generate quotation
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
