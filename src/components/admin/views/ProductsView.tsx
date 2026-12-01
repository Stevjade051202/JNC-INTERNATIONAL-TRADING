"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate, fmtDateTime, genRef, statusLabel } from "@/lib/utils";
import {
  Badge, Modal, Toast, Field, inp, sel, Table, TR, TD,
  Confirm, Spinner, Empty, SearchInput, Btn, PageWrap, Card, CardHeader,
} from "../UI";
import { Plus, Pencil, Trash2 } from "lucide-react";

type Category = { id: string; name: string };
type Brand    = { id: string; name: string };

type Product = {
  id: string;
  code: string;
  name: string;
  category_id: string | null;
  brand_id: string | null;
  description: string | null;
  unit: string;
  purchase_cost: number;
  selling_price: number;
  current_stock: number;
  min_stock: number;
  max_stock: number;
  barcode: string | null;
  status: string;
  created_at: string;
  categories?: { name: string } | null;
  brands?: { name: string } | null;
};

const EMPTY_FORM = {
  code: "",
  name: "",
  category_id: "",
  brand_id: "",
  description: "",
  unit: "unit",
  purchase_cost: "",
  selling_price: "",
  current_stock: "0",
  min_stock: "0",
  max_stock: "0",
  barcode: "",
  status: "active",
};

export default function ProductsView() {
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);
  const [data, setData]             = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands]         = useState<Brand[]>([]);
  const [search, setSearch]         = useState("");
  const [modalOpen, setModalOpen]   = useState(false);
  const [editing, setEditing]       = useState<Product | null>(null);
  const [form, setForm]             = useState({ ...EMPTY_FORM });
  const [confirmId, setConfirmId]   = useState<string | null>(null);
  const [toast, setToast]           = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const db = createClient();

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const [{ data: products }, { data: cats }, { data: brnds }] = await Promise.all([
      db.from("erp_products")
        .select("*, categories(name), brands(name)")
        .order("name"),
      db.from("categories").select("id, name").order("name"),
      db.from("brands").select("id, name").order("name"),
    ]);
    setData((products ?? []) as Product[]);
    setCategories(cats ?? []);
    setBrands(brnds ?? []);
    setLoading(false);
  }

  function showToast(msg: string, type: "success" | "error" = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  function openAdd() {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    setEditing(p);
    setForm({
      code:          p.code,
      name:          p.name,
      category_id:   p.category_id ?? "",
      brand_id:      p.brand_id ?? "",
      description:   p.description ?? "",
      unit:          p.unit,
      purchase_cost: String(p.purchase_cost),
      selling_price: String(p.selling_price),
      current_stock: String(p.current_stock),
      min_stock:     String(p.min_stock),
      max_stock:     String(p.max_stock),
      barcode:       p.barcode ?? "",
      status:        p.status,
    });
    setModalOpen(true);
  }

  function set(key: keyof typeof EMPTY_FORM, value: string) {
    setForm(f => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      code:          form.code.trim(),
      name:          form.name.trim(),
      category_id:   form.category_id || null,
      brand_id:      form.brand_id || null,
      description:   form.description.trim() || null,
      unit:          form.unit.trim() || "unit",
      purchase_cost: parseFloat(form.purchase_cost) || 0,
      selling_price: parseFloat(form.selling_price) || 0,
      current_stock: parseInt(form.current_stock) || 0,
      min_stock:     parseInt(form.min_stock) || 0,
      max_stock:     parseInt(form.max_stock) || 0,
      barcode:       form.barcode.trim() || null,
      status:        form.status,
    };
    if (editing) {
      const { error } = await db.from("erp_products").update(payload).eq("id", editing.id);
      if (error) { showToast(error.message, "error"); setSaving(false); return; }
      showToast("Product updated.");
    } else {
      const { error } = await db.from("erp_products").insert(payload);
      if (error) { showToast(error.message, "error"); setSaving(false); return; }
      showToast("Product added.");
    }
    setSaving(false);
    setModalOpen(false);
    load();
  }

  async function handleDelete() {
    if (!confirmId) return;
    const { error } = await db.from("erp_products").delete().eq("id", confirmId);
    setConfirmId(null);
    if (error) { showToast(error.message, "error"); return; }
    showToast("Product deleted.");
    load();
  }

  const filtered = data.filter(p => {
    const q = search.toLowerCase();
    return !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
  });

  return (
    <PageWrap>
      <Card>
        <CardHeader
          title="Products"
          sub={`${data.length} products`}
          actions={
            <>
              <SearchInput value={search} onChange={setSearch} placeholder="Search by name or code…" />
              <Btn onClick={openAdd}><Plus size={15} /> Add Product</Btn>
            </>
          }
        />

        {loading ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <Empty message={search ? "No products match your search." : "No products yet."} />
        ) : (
          <Table headers={["Code", "Name", "Category", "Unit", "Price", "Stock", "Status", ""]}>
            {filtered.map(p => (
              <TR key={p.id}>
                <TD><span className="font-mono text-xs">{p.code}</span></TD>
                <TD><span className="font-semibold">{p.name}</span></TD>
                <TD>{p.categories?.name ?? <span className="text-slate-400">—</span>}</TD>
                <TD>{p.unit}</TD>
                <TD>{fmt(p.selling_price)}</TD>
                <TD>
                  <span className={p.current_stock <= p.min_stock && p.min_stock > 0 ? "font-bold text-red-600" : ""}>
                    {p.current_stock}
                  </span>
                </TD>
                <TD><Badge status={p.status} /></TD>
                <TD className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Btn variant="ghost" size="sm" onClick={() => openEdit(p)}>
                      <Pencil size={13} />
                    </Btn>
                    <Btn variant="ghost" size="sm" onClick={() => setConfirmId(p.id)}>
                      <Trash2 size={13} className="text-red-500" />
                    </Btn>
                  </div>
                </TD>
              </TR>
            ))}
          </Table>
        )}
      </Card>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Product" : "Add Product"}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Product Code" required>
              <input className={inp} value={form.code} onChange={e => set("code", e.target.value)} required />
            </Field>
            <Field label="Product Name" required>
              <input className={inp} value={form.name} onChange={e => set("name", e.target.value)} required />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category">
              <select className={sel} value={form.category_id} onChange={e => set("category_id", e.target.value)}>
                <option value="">— None —</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Brand">
              <select className={sel} value={form.brand_id} onChange={e => set("brand_id", e.target.value)}>
                <option value="">— None —</option>
                {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Description">
            <textarea className={inp} rows={2} value={form.description} onChange={e => set("description", e.target.value)} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Unit" required>
              <input className={inp} placeholder="e.g. unit, set, kg, box" value={form.unit} onChange={e => set("unit", e.target.value)} required />
            </Field>
            <Field label="Barcode">
              <input className={inp} value={form.barcode} onChange={e => set("barcode", e.target.value)} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Purchase Cost (PHP)" required>
              <input className={inp} type="number" min="0" step="0.01" value={form.purchase_cost} onChange={e => set("purchase_cost", e.target.value)} required />
            </Field>
            <Field label="Selling Price (PHP)" required>
              <input className={inp} type="number" min="0" step="0.01" value={form.selling_price} onChange={e => set("selling_price", e.target.value)} required />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Current Stock">
              <input className={inp} type="number" min="0" value={form.current_stock} onChange={e => set("current_stock", e.target.value)} />
            </Field>
            <Field label="Min Stock">
              <input className={inp} type="number" min="0" value={form.min_stock} onChange={e => set("min_stock", e.target.value)} />
            </Field>
            <Field label="Max Stock">
              <input className={inp} type="number" min="0" value={form.max_stock} onChange={e => set("max_stock", e.target.value)} />
            </Field>
          </div>

          <Field label="Status">
            <select className={sel} value={form.status} onChange={e => set("status", e.target.value)}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </Field>

          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Btn>
            <Btn type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save Changes" : "Add Product"}</Btn>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <Confirm
        open={!!confirmId}
        message="Delete this product? This cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />

      {/* Toast */}
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </PageWrap>
  );
}
