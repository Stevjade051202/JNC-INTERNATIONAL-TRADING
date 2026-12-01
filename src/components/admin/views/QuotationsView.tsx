"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate, fmtDateTime, genRef, statusLabel } from "@/lib/utils";
import {
  Badge, Modal, Toast, Field, inp, sel, Table, TR, TD,
  Confirm, Spinner, Empty, SearchInput, Btn, PageWrap, Card, CardHeader,
} from "../UI";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";

type Quotation = {
  id: string;
  quote_number: string;
  customer_name: string;
  customer_email: string;
  status: string;
  subtotal: number;
  discount: number;
  total_amount: number;
  valid_until: string | null;
  terms: string | null;
  notes: string | null;
  created_at: string;
};

type ToastState = { msg: string; type: "success" | "error" | "info" } | null;

const QUOTE_STATUSES = ["draft", "sent", "accepted", "rejected", "expired"];

const BLANK_FORM = {
  quote_number: "",
  customer_name: "",
  customer_email: "",
  status: "draft",
  subtotal: "",
  discount: "",
  total_amount: "",
  valid_until: "",
  terms: "",
  notes: "",
};

export default function QuotationsView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [toast, setToast] = useState<ToastState>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ ...BLANK_FORM });

  const [selected, setSelected] = useState<Quotation | null>(null);
  const [editStatus, setEditStatus] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const { data, error } = await db
      .from("quotations")
      .select("id, quote_number, customer_name, customer_email, status, subtotal, discount, total_amount, valid_until, terms, notes, created_at")
      .order("created_at", { ascending: false });
    if (!error) setQuotations((data as Quotation[]) ?? []);
    setLoading(false);
  }

  function showToast(msg: string, type: "success" | "error" | "info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  function openAdd() {
    setForm({ ...BLANK_FORM, quote_number: genRef("QUO") });
    setAddOpen(true);
  }

  // Auto-compute total_amount from subtotal - discount
  function handleFormChange(key: keyof typeof BLANK_FORM, value: string) {
    setForm(f => {
      const updated = { ...f, [key]: value };
      if (key === "subtotal" || key === "discount") {
        const sub = parseFloat(key === "subtotal" ? value : f.subtotal) || 0;
        const disc = parseFloat(key === "discount" ? value : f.discount) || 0;
        updated.total_amount = Math.max(0, sub - disc).toFixed(2);
      }
      return updated;
    });
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const db = createClient();
    const { error } = await db.from("quotations").insert({
      quote_number: form.quote_number,
      customer_name: form.customer_name.trim(),
      customer_email: form.customer_email.trim(),
      status: form.status,
      subtotal: parseFloat(form.subtotal) || 0,
      discount: parseFloat(form.discount) || 0,
      total_amount: parseFloat(form.total_amount) || 0,
      valid_until: form.valid_until || null,
      terms: form.terms.trim() || null,
      notes: form.notes.trim() || null,
    });
    if (error) {
      showToast("Failed to create quotation.", "error");
    } else {
      showToast("Quotation created.", "success");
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
      .from("quotations")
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
    const { error } = await db.from("quotations").delete().eq("id", id);
    if (error) {
      showToast("Failed to delete quotation.", "error");
    } else {
      showToast("Quotation deleted.", "success");
      if (selected?.id === id) setSelected(null);
      load();
    }
    setConfirmId(null);
  }

  const filtered = quotations.filter(q => {
    const matchSearch =
      q.quote_number.toLowerCase().includes(search.toLowerCase()) ||
      q.customer_name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter ? q.status === statusFilter : true;
    return matchSearch && matchStatus;
  });

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <Confirm
        open={!!confirmId}
        message="Delete this quotation? This action cannot be undone."
        onConfirm={() => confirmId && handleDelete(confirmId)}
        onCancel={() => setConfirmId(null)}
      />

      <Card>
        <CardHeader
          title="Quotations"
          sub={`${filtered.length} quotation${filtered.length !== 1 ? "s" : ""}`}
          actions={
            <Btn onClick={openAdd}>
              <Plus size={16} /> New Quotation
            </Btn>
          }
        />

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-6 py-3 dark:border-slate-700">
          <SearchInput value={search} onChange={setSearch} placeholder="Search quote # or customer…" />
          <select
            className={sel + " max-w-[180px]"}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {QUOTE_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
        </div>

        <Table
          headers={["Quote #", "Customer", "Total", "Status", "Valid Until", "Actions"]}
          empty={filtered.length === 0}
        >
          {filtered.map(q => (
            <TR key={q.id}>
              <TD>
                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {q.quote_number}
                </span>
              </TD>
              <TD>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-white">{q.customer_name}</p>
                  {q.customer_email && <p className="text-xs text-slate-400">{q.customer_email}</p>}
                </div>
              </TD>
              <TD className="font-semibold">{fmt(Number(q.total_amount))}</TD>
              <TD><Badge status={q.status} /></TD>
              <TD className="text-xs text-slate-400">{fmtDate(q.valid_until)}</TD>
              <TD>
                <div className="flex items-center gap-1">
                  <Btn variant="ghost" size="sm" onClick={() => { setSelected(q); setEditStatus(q.status); }}>
                    <Eye size={14} />
                  </Btn>
                  <Btn variant="ghost" size="sm" onClick={() => setConfirmId(q.id)}>
                    <Trash2 size={14} className="text-red-400" />
                  </Btn>
                </div>
              </TD>
            </TR>
          ))}
        </Table>
      </Card>

      {/* Add Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New Quotation" size="lg">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Quote Number" required>
              <input className={inp} value={form.quote_number} onChange={e => handleFormChange("quote_number", e.target.value)} required />
            </Field>
            <Field label="Status">
              <select className={sel} value={form.status} onChange={e => handleFormChange("status", e.target.value)}>
                {QUOTE_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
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
          <div className="grid grid-cols-3 gap-4">
            <Field label="Subtotal">
              <input className={inp} type="number" min={0} step="0.01" value={form.subtotal} onChange={e => handleFormChange("subtotal", e.target.value)} placeholder="0.00" />
            </Field>
            <Field label="Discount">
              <input className={inp} type="number" min={0} step="0.01" value={form.discount} onChange={e => handleFormChange("discount", e.target.value)} placeholder="0.00" />
            </Field>
            <Field label="Total Amount">
              <input className={inp + " bg-slate-50"} type="number" min={0} step="0.01" value={form.total_amount} onChange={e => handleFormChange("total_amount", e.target.value)} placeholder="0.00" readOnly />
            </Field>
          </div>
          <Field label="Valid Until">
            <input className={inp} type="date" value={form.valid_until} onChange={e => handleFormChange("valid_until", e.target.value)} />
          </Field>
          <Field label="Terms">
            <textarea className={inp + " resize-none"} rows={2} value={form.terms} onChange={e => handleFormChange("terms", e.target.value)} placeholder="Payment terms…" />
          </Field>
          <Field label="Notes">
            <textarea className={inp + " resize-none"} rows={2} value={form.notes} onChange={e => handleFormChange("notes", e.target.value)} placeholder="Optional notes…" />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Btn>
            <Btn type="submit" disabled={saving}>{saving ? "Saving…" : "Create Quotation"}</Btn>
          </div>
        </form>
      </Modal>

      {/* Detail Drawer */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Quotation ${selected?.quote_number ?? ""}`} size="lg">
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
                <p className="mt-1 text-slate-700 dark:text-slate-300">{fmt(Number(selected.subtotal))}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Discount</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{fmt(Number(selected.discount))}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Total Amount</p>
                <p className="mt-1 font-bold text-slate-800 dark:text-white">{fmt(Number(selected.total_amount))}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Valid Until</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{fmtDate(selected.valid_until)}</p>
              </div>
              {selected.terms && (
                <div className="col-span-2">
                  <p className="text-xs font-bold text-slate-400 uppercase">Terms</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{selected.terms}</p>
                </div>
              )}
              {selected.notes && (
                <div className="col-span-2">
                  <p className="text-xs font-bold text-slate-400 uppercase">Notes</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{selected.notes}</p>
                </div>
              )}
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Created</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{fmtDateTime(selected.created_at)}</p>
              </div>
            </div>

            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Field label="Update Status">
                  <select className={sel} value={editStatus} onChange={e => setEditStatus(e.target.value)}>
                    {QUOTE_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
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
                <Trash2 size={14} /> Delete Quotation
              </Btn>
              <Btn variant="secondary" onClick={() => setSelected(null)}>Close</Btn>
            </div>
          </div>
        )}
      </Modal>
    </PageWrap>
  );
}
