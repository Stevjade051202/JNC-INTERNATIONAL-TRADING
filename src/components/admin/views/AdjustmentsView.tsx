"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { genRef, fmtDateTime } from "@/lib/utils";
import {
  Modal, Toast, Field, inp, sel, Table, TR, TD,
  Spinner, Btn, PageWrap, Card, CardHeader, SearchInput,
} from "../UI";
import { SlidersHorizontal } from "lucide-react";

type Product = { id: string; code: string; name: string; current_stock: number; unit: string };
type Transaction = {
  id: string;
  reference: string | null;
  product_name: string;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  reason: string | null;
  created_at: string;
};

type ToastState = { msg: string; type: "success" | "error" | "info" } | null;

export default function AdjustmentsView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [search, setSearch] = useState("");

  // Form state
  const [productId, setProductId] = useState("");
  const [newQuantity, setNewQuantity] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const [{ data: prods }, { data: txns }] = await Promise.all([
      db
        .from("erp_products")
        .select("id, code, name, current_stock, unit")
        .eq("status", "active")
        .order("name", { ascending: true }),
      db
        .from("inventory_transactions")
        .select("id, reference, product_name, quantity, previous_stock, new_stock, reason, created_at")
        .eq("type", "adjustment")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    setProducts((prods as Product[]) ?? []);
    setTransactions((txns as Transaction[]) ?? []);
    setLoading(false);
  }

  function openModal() {
    setProductId("");
    setNewQuantity("");
    setReason("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!productId || newQuantity === "") return;
    const newQty = parseInt(newQuantity, 10);
    if (isNaN(newQty) || newQty < 0) {
      showToast("New quantity must be 0 or greater.", "error");
      return;
    }
    if (!reason.trim()) {
      showToast("A reason is required for adjustments.", "error");
      return;
    }

    setSaving(true);
    const db = createClient();

    // Get current product state
    const { data: prod, error: prodErr } = await db
      .from("erp_products")
      .select("current_stock, name")
      .eq("id", productId)
      .single();

    if (prodErr || !prod) {
      showToast("Failed to load product data.", "error");
      setSaving(false);
      return;
    }

    const previousStock = prod.current_stock;
    const delta = newQty - previousStock; // Can be negative

    const reference = genRef("ADJ");

    // Insert transaction
    const { error: txErr } = await db.from("inventory_transactions").insert({
      product_id: productId,
      product_name: prod.name,
      type: "adjustment",
      quantity: delta,
      previous_stock: previousStock,
      new_stock: newQty,
      reference,
      reason: reason.trim(),
      created_by: "Admin",
    });

    if (txErr) {
      showToast("Failed to record adjustment.", "error");
      setSaving(false);
      return;
    }

    // Update product stock
    const { error: upErr } = await db
      .from("erp_products")
      .update({ current_stock: newQty, updated_at: new Date().toISOString() })
      .eq("id", productId);

    if (upErr) {
      showToast("Adjustment recorded but stock update failed.", "error");
      setSaving(false);
      return;
    }

    showToast("Adjustment recorded.", "success");
    setModalOpen(false);
    setSaving(false);
    load();
  }

  function showToast(msg: string, type: "success" | "error" | "info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  const filtered = transactions.filter(
    t =>
      t.product_name.toLowerCase().includes(search.toLowerCase()) ||
      (t.reference ?? "").toLowerCase().includes(search.toLowerCase()),
  );

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      <Card>
        <CardHeader
          title="Stock Adjustments"
          sub="Correct inventory levels"
          actions={
            <Btn onClick={openModal}>
              <SlidersHorizontal size={16} /> New Adjustment
            </Btn>
          }
        />

        {/* Search */}
        <div className="border-b border-slate-100 px-6 py-3 dark:border-slate-700">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by product or reference…" />
        </div>

        <Table
          headers={["Reference", "Product", "Change", "Before", "After", "Reason", "Date"]}
          empty={filtered.length === 0}
        >
          {filtered.map(t => {
            const isPositive = t.quantity >= 0;
            return (
              <TR key={t.id}>
                <TD>
                  <span className="font-mono text-xs text-slate-500">{t.reference ?? "—"}</span>
                </TD>
                <TD>
                  <span className="font-semibold">{t.product_name}</span>
                </TD>
                <TD>
                  <span className={`font-bold ${isPositive ? "text-green-600" : "text-red-600"}`}>
                    {isPositive ? "+" : ""}{t.quantity}
                  </span>
                </TD>
                <TD>{t.previous_stock}</TD>
                <TD>
                  <span className="font-semibold text-slate-800 dark:text-white">{t.new_stock}</span>
                </TD>
                <TD>{t.reason ?? <span className="text-slate-400">—</span>}</TD>
                <TD className="text-xs text-slate-400">{fmtDateTime(t.created_at)}</TD>
              </TR>
            );
          })}
        </Table>
      </Card>

      {/* Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Stock Adjustment">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Product" required>
            <select
              className={sel}
              value={productId}
              onChange={e => setProductId(e.target.value)}
              required
            >
              <option value="">Select a product…</option>
              {products.map(p => (
                <option key={p.id} value={p.id}>
                  [{p.code}] {p.name} — current: {p.current_stock} {p.unit}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Corrected Stock Quantity" required>
            <input
              className={inp}
              type="number"
              min={0}
              value={newQuantity}
              onChange={e => setNewQuantity(e.target.value)}
              placeholder="Enter the actual count"
              required
            />
            {productId && newQuantity !== "" && (
              <p className="mt-1 text-xs text-slate-400">
                {(() => {
                  const prod = products.find(p => p.id === productId);
                  if (!prod) return null;
                  const delta = parseInt(newQuantity, 10) - prod.current_stock;
                  if (isNaN(delta)) return null;
                  return delta === 0
                    ? "No change."
                    : `Difference: ${delta > 0 ? "+" : ""}${delta} from current ${prod.current_stock}`;
                })()}
              </p>
            )}
          </Field>

          <Field label="Reason" required>
            <input
              className={inp}
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. Physical count correction"
              required
            />
          </Field>

          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Btn>
            <Btn type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save Adjustment"}
            </Btn>
          </div>
        </form>
      </Modal>
    </PageWrap>
  );
}
