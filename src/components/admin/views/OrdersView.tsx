"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate, fmtDateTime, genRef, statusLabel } from "@/lib/utils";
import {
  Badge, Modal, Toast, Field, inp, sel, Table, TR, TD,
  Confirm, Spinner, Empty, SearchInput, Btn, PageWrap, Card, CardHeader,
} from "../UI";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  status: string;
  total_amount: number;
  notes: string | null;
  created_at: string;
};

type ToastState = { msg: string; type: "success" | "error" | "info" } | null;

const ORDER_STATUSES = ["pending", "reviewing", "approved", "processing", "ready", "shipped", "delivered", "cancelled"];

const BLANK_FORM = {
  order_number: "",
  customer_name: "",
  customer_email: "",
  status: "pending",
  total_amount: "",
  notes: "",
};

export default function OrdersView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [toast, setToast] = useState<ToastState>(null);

  // Add modal
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ ...BLANK_FORM });

  // Detail drawer
  const [selected, setSelected] = useState<Order | null>(null);
  const [editStatus, setEditStatus] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  // Delete confirm
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const { data, error } = await db
      .from("orders")
      .select("id, order_number, customer_name, customer_email, status, total_amount, notes, created_at")
      .order("created_at", { ascending: false });
    if (!error) setOrders((data as Order[]) ?? []);
    setLoading(false);
  }

  function showToast(msg: string, type: "success" | "error" | "info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  function openAdd() {
    setForm({ ...BLANK_FORM, order_number: genRef("ORD") });
    setAddOpen(true);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const db = createClient();
    const { error } = await db.from("orders").insert({
      order_number: form.order_number,
      customer_name: form.customer_name.trim(),
      customer_email: form.customer_email.trim(),
      status: form.status,
      total_amount: parseFloat(form.total_amount) || 0,
      notes: form.notes.trim() || null,
    });
    if (error) {
      showToast("Failed to create order.", "error");
    } else {
      showToast("Order created.", "success");
      setAddOpen(false);
      load();
    }
    setSaving(false);
  }

  function openDetail(order: Order) {
    setSelected(order);
    setEditStatus(order.status);
  }

  async function saveStatus() {
    if (!selected) return;
    setSavingStatus(true);
    const db = createClient();
    const { error } = await db
      .from("orders")
      .update({ status: editStatus, updated_at: new Date().toISOString() })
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
    const { error } = await db.from("orders").delete().eq("id", id);
    if (error) {
      showToast("Failed to delete order.", "error");
    } else {
      showToast("Order deleted.", "success");
      if (selected?.id === id) setSelected(null);
      load();
    }
    setConfirmId(null);
  }

  const filtered = orders.filter(o => {
    const matchSearch =
      o.order_number.toLowerCase().includes(search.toLowerCase()) ||
      o.customer_name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter ? o.status === statusFilter : true;
    return matchSearch && matchStatus;
  });

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <Confirm
        open={!!confirmId}
        message="Delete this order? This action cannot be undone."
        onConfirm={() => confirmId && handleDelete(confirmId)}
        onCancel={() => setConfirmId(null)}
      />

      <Card>
        <CardHeader
          title="Orders"
          sub={`${filtered.length} order${filtered.length !== 1 ? "s" : ""}`}
          actions={
            <Btn onClick={openAdd}>
              <Plus size={16} /> New Order
            </Btn>
          }
        />

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-6 py-3 dark:border-slate-700">
          <SearchInput value={search} onChange={setSearch} placeholder="Search order # or customer…" />
          <select
            className={sel + " max-w-[180px]"}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map(s => (
              <option key={s} value={s}>{statusLabel(s)}</option>
            ))}
          </select>
        </div>

        <Table
          headers={["Order #", "Customer", "Email", "Amount", "Status", "Date", "Actions"]}
          empty={filtered.length === 0}
        >
          {filtered.map(o => (
            <TR key={o.id}>
              <TD>
                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {o.order_number}
                </span>
              </TD>
              <TD>
                <span className="font-semibold text-slate-800 dark:text-white">{o.customer_name}</span>
              </TD>
              <TD className="text-xs text-slate-500">{o.customer_email || "—"}</TD>
              <TD className="font-semibold">{fmt(Number(o.total_amount))}</TD>
              <TD><Badge status={o.status} /></TD>
              <TD className="text-xs text-slate-400">{fmtDate(o.created_at)}</TD>
              <TD>
                <div className="flex items-center gap-1">
                  <Btn variant="ghost" size="sm" onClick={() => openDetail(o)}>
                    <Eye size={14} />
                  </Btn>
                  <Btn variant="ghost" size="sm" onClick={() => setConfirmId(o.id)}>
                    <Trash2 size={14} className="text-red-400" />
                  </Btn>
                </div>
              </TD>
            </TR>
          ))}
        </Table>
      </Card>

      {/* Add Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New Order">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Order Number" required>
              <input className={inp} value={form.order_number} onChange={e => setForm(f => ({ ...f, order_number: e.target.value }))} required />
            </Field>
            <Field label="Status">
              <select className={sel} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {ORDER_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Customer Name" required>
            <input className={inp} value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} placeholder="Full name" required />
          </Field>
          <Field label="Customer Email">
            <input className={inp} type="email" value={form.customer_email} onChange={e => setForm(f => ({ ...f, customer_email: e.target.value }))} placeholder="email@example.com" />
          </Field>
          <Field label="Total Amount">
            <input className={inp} type="number" min={0} step="0.01" value={form.total_amount} onChange={e => setForm(f => ({ ...f, total_amount: e.target.value }))} placeholder="0.00" />
          </Field>
          <Field label="Notes">
            <textarea className={inp + " resize-none"} rows={3} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes…" />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Btn>
            <Btn type="submit" disabled={saving}>{saving ? "Saving…" : "Create Order"}</Btn>
          </div>
        </form>
      </Modal>

      {/* Detail Drawer */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Order ${selected?.order_number ?? ""}`} size="lg">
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
                <p className="text-xs font-bold text-slate-400 uppercase">Total Amount</p>
                <p className="mt-1 font-bold text-slate-800 dark:text-white">{fmt(Number(selected.total_amount))}</p>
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

            {/* Status Edit */}
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Field label="Update Status">
                  <select
                    className={sel}
                    value={editStatus}
                    onChange={e => setEditStatus(e.target.value)}
                  >
                    {ORDER_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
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
                <Trash2 size={14} /> Delete Order
              </Btn>
              <Btn variant="secondary" onClick={() => setSelected(null)}>Close</Btn>
            </div>
          </div>
        )}
      </Modal>
    </PageWrap>
  );
}
