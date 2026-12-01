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
  customer_email: string;
  status: string;
  subtotal: number;
  tax: number;
  discount: number;
  total_amount: number;
  amount_paid: number;
  due_date: string | null;
  notes: string | null;
  created_at: string;
};

type ToastState = { msg: string; type: "success" | "error" | "info" } | null;

const INVOICE_STATUSES = ["draft", "sent", "paid", "partial", "overdue", "cancelled"];

const BLANK_FORM = {
  invoice_number: "",
  customer_name: "",
  customer_email: "",
  status: "draft",
  subtotal: "",
  tax: "",
  discount: "",
  total_amount: "",
  amount_paid: "",
  due_date: "",
  notes: "",
};

export default function InvoicesView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [toast, setToast] = useState<ToastState>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ ...BLANK_FORM });

  const [selected, setSelected] = useState<Invoice | null>(null);
  const [editStatus, setEditStatus] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const { data, error } = await db
      .from("invoices")
      .select("id, invoice_number, customer_name, customer_email, status, subtotal, tax, discount, total_amount, amount_paid, due_date, notes, created_at")
      .order("created_at", { ascending: false });
    if (!error) setInvoices((data as Invoice[]) ?? []);
    setLoading(false);
  }

  function showToast(msg: string, type: "success" | "error" | "info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  function openAdd() {
    setForm({ ...BLANK_FORM, invoice_number: genRef("INV") });
    setAddOpen(true);
  }

  function handleFormChange(key: keyof typeof BLANK_FORM, value: string) {
    setForm(f => {
      const updated = { ...f, [key]: value };
      if (key === "subtotal" || key === "tax" || key === "discount") {
        const sub  = parseFloat(key === "subtotal"  ? value : f.subtotal)  || 0;
        const tax  = parseFloat(key === "tax"        ? value : f.tax)        || 0;
        const disc = parseFloat(key === "discount"  ? value : f.discount)  || 0;
        updated.total_amount = Math.max(0, sub + tax - disc).toFixed(2);
      }
      return updated;
    });
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const db = createClient();
    const { error } = await db.from("invoices").insert({
      invoice_number: form.invoice_number,
      customer_name: form.customer_name.trim(),
      customer_email: form.customer_email.trim(),
      status: form.status,
      subtotal: parseFloat(form.subtotal) || 0,
      tax: parseFloat(form.tax) || 0,
      discount: parseFloat(form.discount) || 0,
      total_amount: parseFloat(form.total_amount) || 0,
      amount_paid: parseFloat(form.amount_paid) || 0,
      due_date: form.due_date || null,
      notes: form.notes.trim() || null,
    });
    if (error) {
      showToast("Failed to create invoice.", "error");
    } else {
      showToast("Invoice created.", "success");
      setAddOpen(false);
      load();
    }
    setSaving(false);
  }

  async function saveStatus() {
    if (!selected) return;
    setSavingStatus(true);
    const db = createClient();
    const { error } = await db
      .from("invoices")
      .update({ status: editStatus })
      .eq("id", selected.id);
    if (error) {
      showToast("Failed to update status.", "error");
    } else {
      showToast("Status updated.", "success");
      setSelected({ ...selected, status: editStatus });
      load();
    }
    setSavingStatus(false);
  }

  async function handleDelete(id: string) {
    const db = createClient();
    const { error } = await db.from("invoices").delete().eq("id", id);
    if (error) {
      showToast("Failed to delete invoice.", "error");
    } else {
      showToast("Invoice deleted.", "success");
      if (selected?.id === id) setSelected(null);
      load();
    }
    setConfirmId(null);
  }

  const filtered = invoices.filter(inv => {
    const matchSearch =
      inv.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
      inv.customer_name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter ? inv.status === statusFilter : true;
    return matchSearch && matchStatus;
  });

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <Confirm
        open={!!confirmId}
        message="Delete this invoice? This action cannot be undone."
        onConfirm={() => confirmId && handleDelete(confirmId)}
        onCancel={() => setConfirmId(null)}
      />

      <Card>
        <CardHeader
          title="Invoices"
          sub={`${filtered.length} invoice${filtered.length !== 1 ? "s" : ""}`}
          actions={
            <Btn onClick={openAdd}>
              <Plus size={16} /> New Invoice
            </Btn>
          }
        />

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-6 py-3 dark:border-slate-700">
          <SearchInput value={search} onChange={setSearch} placeholder="Search invoice # or customer…" />
          <select
            className={sel + " max-w-[180px]"}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {INVOICE_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
        </div>

        <Table
          headers={["Invoice #", "Customer", "Total", "Paid", "Status", "Due Date", "Actions"]}
          empty={filtered.length === 0}
        >
          {filtered.map(inv => (
            <TR key={inv.id}>
              <TD>
                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {inv.invoice_number}
                </span>
              </TD>
              <TD>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-white">{inv.customer_name}</p>
                  {inv.customer_email && <p className="text-xs text-slate-400">{inv.customer_email}</p>}
                </div>
              </TD>
              <TD className="font-semibold">{fmt(Number(inv.total_amount))}</TD>
              <TD className="text-green-600 font-semibold">{fmt(Number(inv.amount_paid))}</TD>
              <TD><Badge status={inv.status} /></TD>
              <TD className="text-xs text-slate-400">{fmtDate(inv.due_date)}</TD>
              <TD>
                <div className="flex items-center gap-1">
                  <Btn variant="ghost" size="sm" onClick={() => { setSelected(inv); setEditStatus(inv.status); }}>
                    <Eye size={14} />
                  </Btn>
                  <Btn variant="ghost" size="sm" onClick={() => setConfirmId(inv.id)}>
                    <Trash2 size={14} className="text-red-400" />
                  </Btn>
                </div>
              </TD>
            </TR>
          ))}
        </Table>
      </Card>

      {/* Add Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New Invoice" size="lg">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Invoice Number" required>
              <input className={inp} value={form.invoice_number} onChange={e => handleFormChange("invoice_number", e.target.value)} required />
            </Field>
            <Field label="Status">
              <select className={sel} value={form.status} onChange={e => handleFormChange("status", e.target.value)}>
                {INVOICE_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Customer Name" required>
              <input className={inp} value={form.customer_name} onChange={e => handleFormChange("customer_name", e.target.value)} placeholder="Full name" required />
            </Field>
            <Field label="Customer Email">
              <input className={inp} type="email" value={form.customer_email} onChange={e => handleFormChange("customer_email", e.target.value)} placeholder="email@example.com" />
            </Field>
          </div>
          <div className="grid grid-cols-4 gap-4">
            <Field label="Subtotal">
              <input className={inp} type="number" min={0} step="0.01" value={form.subtotal} onChange={e => handleFormChange("subtotal", e.target.value)} placeholder="0.00" />
            </Field>
            <Field label="Tax">
              <input className={inp} type="number" min={0} step="0.01" value={form.tax} onChange={e => handleFormChange("tax", e.target.value)} placeholder="0.00" />
            </Field>
            <Field label="Discount">
              <input className={inp} type="number" min={0} step="0.01" value={form.discount} onChange={e => handleFormChange("discount", e.target.value)} placeholder="0.00" />
            </Field>
            <Field label="Total Amount">
              <input className={inp + " bg-slate-50"} type="number" min={0} step="0.01" value={form.total_amount} readOnly placeholder="0.00" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Amount Paid">
              <input className={inp} type="number" min={0} step="0.01" value={form.amount_paid} onChange={e => handleFormChange("amount_paid", e.target.value)} placeholder="0.00" />
            </Field>
            <Field label="Due Date">
              <input className={inp} type="date" value={form.due_date} onChange={e => handleFormChange("due_date", e.target.value)} />
            </Field>
          </div>
          <Field label="Notes">
            <textarea className={inp + " resize-none"} rows={3} value={form.notes} onChange={e => handleFormChange("notes", e.target.value)} placeholder="Optional notes…" />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Btn>
            <Btn type="submit" disabled={saving}>{saving ? "Saving…" : "Create Invoice"}</Btn>
          </div>
        </form>
      </Modal>

      {/* Detail Drawer */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Invoice ${selected?.invoice_number ?? ""}`} size="lg">
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-700/40">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Customer</p>
                <p className="mt-1 font-semibold text-slate-800 dark:text-white">{selected.customer_name}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Email</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{selected.customer_email || "—"}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Subtotal</p>
                <p className="mt-1">{fmt(Number(selected.subtotal))}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Tax</p>
                <p className="mt-1">{fmt(Number(selected.tax))}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Discount</p>
                <p className="mt-1">{fmt(Number(selected.discount))}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Total Amount</p>
                <p className="mt-1 font-bold text-slate-800 dark:text-white">{fmt(Number(selected.total_amount))}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Amount Paid</p>
                <p className="mt-1 font-bold text-green-600">{fmt(Number(selected.amount_paid))}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Balance</p>
                <p className="mt-1 font-bold text-orange-600">{fmt(Math.max(0, Number(selected.total_amount) - Number(selected.amount_paid)))}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Due Date</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{fmtDate(selected.due_date)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Created</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{fmtDateTime(selected.created_at)}</p>
              </div>
              {selected.notes && (
                <div className="col-span-2">
                  <p className="text-xs font-bold text-slate-400 uppercase">Notes</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{selected.notes}</p>
                </div>
              )}
            </div>

            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Field label="Update Status">
                  <select className={sel} value={editStatus} onChange={e => setEditStatus(e.target.value)}>
                    {INVOICE_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
                  </select>
                </Field>
              </div>
              <Btn onClick={saveStatus} disabled={savingStatus || editStatus === selected.status}>
                {savingStatus ? "Saving…" : "Update Status"}
              </Btn>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500">Current status:</span>
              <Badge status={selected.status} />
            </div>

            <div className="flex justify-between pt-2">
              <Btn variant="danger" size="sm" onClick={() => { setConfirmId(selected.id); setSelected(null); }}>
                <Trash2 size={14} /> Delete Invoice
              </Btn>
              <Btn variant="secondary" onClick={() => setSelected(null)}>Close</Btn>
            </div>
          </div>
        )}
      </Modal>
    </PageWrap>
  );
}
