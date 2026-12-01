"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate, fmtDateTime, genRef, statusLabel } from "@/lib/utils";
import {
  Badge, Modal, Toast, Field, inp, sel, Table, TR, TD,
  Confirm, Spinner, Empty, SearchInput, Btn, PageWrap, Card, CardHeader,
} from "../UI";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";

type Invoice = {
  id: string;
  invoice_number: string;
  customer_name: string;
  total_amount: number;
  amount_paid: number;
};

type Payment = {
  id: string;
  invoice_id: string;
  reference: string;
  amount: number;
  method: string;
  date: string;
  notes: string | null;
  created_at: string;
  invoices: { invoice_number: string; customer_name: string } | null;
};

type ToastState = { msg: string; type: "success" | "error" | "info" } | null;

const PAYMENT_METHODS = ["cash", "bank_transfer", "check", "online", "other"];

const BLANK_FORM = {
  invoice_id: "",
  reference: "",
  amount: "",
  method: "cash",
  date: new Date().toISOString().slice(0, 10),
  notes: "",
};

export default function PaymentsView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<ToastState>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ ...BLANK_FORM });

  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const [{ data: pays }, { data: invs }] = await Promise.all([
      db
        .from("payments")
        .select("id, invoice_id, reference, amount, method, date, notes, created_at, invoices(invoice_number, customer_name)")
        .order("created_at", { ascending: false }),
      db
        .from("invoices")
        .select("id, invoice_number, customer_name, total_amount, amount_paid")
        .not("status", "eq", "cancelled")
        .order("invoice_number", { ascending: false }),
    ]);
    setPayments((pays as Payment[]) ?? []);
    setInvoices((invs as Invoice[]) ?? []);
    setLoading(false);
  }

  function showToast(msg: string, type: "success" | "error" | "info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  function openAdd() {
    setForm({ ...BLANK_FORM, reference: genRef("PAY") });
    setAddOpen(true);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (isNaN(amount) || amount <= 0) {
      showToast("Amount must be greater than 0.", "error");
      return;
    }
    if (!form.invoice_id) {
      showToast("Please select an invoice.", "error");
      return;
    }
    setSaving(true);
    const db = createClient();

    // Insert payment
    const { error: payErr } = await db.from("payments").insert({
      invoice_id: form.invoice_id,
      reference: form.reference,
      amount,
      method: form.method,
      date: form.date,
      notes: form.notes.trim() || null,
    });

    if (payErr) {
      showToast("Failed to record payment.", "error");
      setSaving(false);
      return;
    }

    // Update invoice amount_paid
    const inv = invoices.find(i => i.id === form.invoice_id);
    if (inv) {
      const newPaid = Number(inv.amount_paid) + amount;
      const isFullyPaid = newPaid >= Number(inv.total_amount);
      await db
        .from("invoices")
        .update({
          amount_paid: newPaid,
          status: isFullyPaid ? "paid" : "partial",
        })
        .eq("id", form.invoice_id);
    }

    showToast("Payment recorded.", "success");
    setAddOpen(false);
    setSaving(false);
    load();
  }

  async function handleDelete(id: string) {
    const db = createClient();
    // Find payment to reverse invoice amount_paid
    const payment = payments.find(p => p.id === id);
    const { error } = await db.from("payments").delete().eq("id", id);
    if (error) {
      showToast("Failed to delete payment.", "error");
    } else {
      // Reverse amount_paid on invoice
      if (payment) {
        const inv = invoices.find(i => i.id === payment.invoice_id);
        if (inv) {
          const newPaid = Math.max(0, Number(inv.amount_paid) - Number(payment.amount));
          await db
            .from("invoices")
            .update({ amount_paid: newPaid, status: newPaid <= 0 ? "sent" : "partial" })
            .eq("id", payment.invoice_id);
        }
      }
      showToast("Payment deleted.", "success");
      load();
    }
    setConfirmId(null);
  }

  const filtered = payments.filter(p => {
    const inv = p.invoices;
    return (
      p.reference.toLowerCase().includes(search.toLowerCase()) ||
      (inv?.invoice_number ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (inv?.customer_name ?? "").toLowerCase().includes(search.toLowerCase())
    );
  });

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <Confirm
        open={!!confirmId}
        message="Delete this payment? The invoice amount paid will be reversed."
        onConfirm={() => confirmId && handleDelete(confirmId)}
        onCancel={() => setConfirmId(null)}
      />

      <Card>
        <CardHeader
          title="Payments"
          sub={`${filtered.length} payment${filtered.length !== 1 ? "s" : ""}`}
          actions={
            <Btn onClick={openAdd}>
              <Plus size={16} /> Record Payment
            </Btn>
          }
        />

        <div className="border-b border-slate-100 px-6 py-3 dark:border-slate-700">
          <SearchInput value={search} onChange={setSearch} placeholder="Search reference, invoice, or customer…" />
        </div>

        <Table
          headers={["Reference", "Invoice", "Customer", "Amount", "Method", "Date", "Actions"]}
          empty={filtered.length === 0}
        >
          {filtered.map(p => (
            <TR key={p.id}>
              <TD>
                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {p.reference}
                </span>
              </TD>
              <TD>
                <span className="font-mono text-xs text-slate-500">
                  {p.invoices?.invoice_number ?? "—"}
                </span>
              </TD>
              <TD className="font-semibold text-slate-800 dark:text-white">
                {p.invoices?.customer_name ?? "—"}
              </TD>
              <TD className="font-bold text-green-600">{fmt(Number(p.amount))}</TD>
              <TD><Badge status={p.method} /></TD>
              <TD className="text-xs text-slate-400">{fmtDate(p.date)}</TD>
              <TD>
                <Btn variant="ghost" size="sm" onClick={() => setConfirmId(p.id)}>
                  <Trash2 size={14} className="text-red-400" />
                </Btn>
              </TD>
            </TR>
          ))}
        </Table>
      </Card>

      {/* Add Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Record Payment" size="md">
        <form onSubmit={handleAdd} className="space-y-4">
          <Field label="Invoice" required>
            <select
              className={sel}
              value={form.invoice_id}
              onChange={e => setForm(f => ({ ...f, invoice_id: e.target.value }))}
              required
            >
              <option value="">Select an invoice…</option>
              {invoices.map(inv => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoice_number} — {inv.customer_name} ({fmt(Number(inv.total_amount))})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Reference">
            <input
              className={inp}
              value={form.reference}
              onChange={e => setForm(f => ({ ...f, reference: e.target.value }))}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Amount" required>
              <input
                className={inp}
                type="number"
                min={0.01}
                step="0.01"
                value={form.amount}
                onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                placeholder="0.00"
                required
              />
            </Field>
            <Field label="Date" required>
              <input
                className={inp}
                type="date"
                value={form.date}
                onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                required
              />
            </Field>
          </div>
          <Field label="Payment Method">
            <select
              className={sel}
              value={form.method}
              onChange={e => setForm(f => ({ ...f, method: e.target.value }))}
            >
              {PAYMENT_METHODS.map(m => <option key={m} value={m}>{statusLabel(m)}</option>)}
            </select>
          </Field>
          <Field label="Notes">
            <textarea
              className={inp + " resize-none"}
              rows={2}
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Optional notes…"
            />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Btn>
            <Btn type="submit" disabled={saving}>{saving ? "Saving…" : "Record Payment"}</Btn>
          </div>
        </form>
      </Modal>
    </PageWrap>
  );
}
