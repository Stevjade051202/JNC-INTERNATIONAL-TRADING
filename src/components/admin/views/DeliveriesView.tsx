"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate, fmtDateTime, genRef, statusLabel } from "@/lib/utils";
import {
  Badge, Modal, Toast, Field, inp, sel, Table, TR, TD,
  Confirm, Spinner, Empty, SearchInput, Btn, PageWrap, Card, CardHeader,
} from "../UI";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";

type Delivery = {
  id: string;
  reference: string;
  tracking_number: string | null;
  customer_name: string;
  address: string;
  status: string;
  assigned_to: string | null;
  scheduled_date: string | null;
  delivered_date: string | null;
  notes: string | null;
  created_at: string;
};

type ToastState = { msg: string; type: "success" | "error" | "info" } | null;

const DELIVERY_STATUSES = ["pending", "assigned", "in_transit", "delivered", "failed"];

const BLANK_FORM = {
  reference: "",
  tracking_number: "",
  customer_name: "",
  address: "",
  status: "pending",
  assigned_to: "",
  scheduled_date: "",
  delivered_date: "",
  notes: "",
};

export default function DeliveriesView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [toast, setToast] = useState<ToastState>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ ...BLANK_FORM });

  const [selected, setSelected] = useState<Delivery | null>(null);
  const [editStatus, setEditStatus] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const { data, error } = await db
      .from("deliveries")
      .select("id, reference, tracking_number, customer_name, address, status, assigned_to, scheduled_date, delivered_date, notes, created_at")
      .order("created_at", { ascending: false });
    if (!error) setDeliveries((data as Delivery[]) ?? []);
    setLoading(false);
  }

  function showToast(msg: string, type: "success" | "error" | "info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  function openAdd() {
    setForm({ ...BLANK_FORM, reference: genRef("DEL") });
    setAddOpen(true);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const db = createClient();
    const { error } = await db.from("deliveries").insert({
      reference: form.reference,
      tracking_number: form.tracking_number.trim() || null,
      customer_name: form.customer_name.trim(),
      address: form.address.trim(),
      status: form.status,
      assigned_to: form.assigned_to.trim() || null,
      scheduled_date: form.scheduled_date || null,
      delivered_date: form.delivered_date || null,
      notes: form.notes.trim() || null,
    });
    if (error) {
      showToast("Failed to create delivery.", "error");
    } else {
      showToast("Delivery created.", "success");
      setAddOpen(false);
      load();
    }
    setSaving(false);
  }

  async function saveStatus() {
    if (!selected) return;
    setSavingStatus(true);
    const db = createClient();
    const updateData: Record<string, unknown> = { status: editStatus };
    if (editStatus === "delivered" && !selected.delivered_date) {
      updateData.delivered_date = new Date().toISOString().slice(0, 10);
    }
    const { error } = await db
      .from("deliveries")
      .update(updateData)
      .eq("id", selected.id);
    if (error) {
      showToast("Failed to update status.", "error");
    } else {
      showToast("Status updated.", "success");
      setSelected({ ...selected, status: editStatus, delivered_date: updateData.delivered_date as string ?? selected.delivered_date });
      load();
    }
    setSavingStatus(false);
  }

  async function handleDelete(id: string) {
    const db = createClient();
    const { error } = await db.from("deliveries").delete().eq("id", id);
    if (error) {
      showToast("Failed to delete delivery.", "error");
    } else {
      showToast("Delivery deleted.", "success");
      if (selected?.id === id) setSelected(null);
      load();
    }
    setConfirmId(null);
  }

  function truncate(str: string, len = 40) {
    return str.length > len ? str.slice(0, len) + "…" : str;
  }

  const filtered = deliveries.filter(d => {
    const matchSearch =
      d.reference.toLowerCase().includes(search.toLowerCase()) ||
      d.customer_name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter ? d.status === statusFilter : true;
    return matchSearch && matchStatus;
  });

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <Confirm
        open={!!confirmId}
        message="Delete this delivery record? This action cannot be undone."
        onConfirm={() => confirmId && handleDelete(confirmId)}
        onCancel={() => setConfirmId(null)}
      />

      <Card>
        <CardHeader
          title="Deliveries"
          sub={`${filtered.length} deliver${filtered.length !== 1 ? "ies" : "y"}`}
          actions={
            <Btn onClick={openAdd}>
              <Plus size={16} /> New Delivery
            </Btn>
          }
        />

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-6 py-3 dark:border-slate-700">
          <SearchInput value={search} onChange={setSearch} placeholder="Search reference or customer…" />
          <select
            className={sel + " max-w-[180px]"}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {DELIVERY_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
        </div>

        <Table
          headers={["Reference", "Customer", "Address", "Status", "Scheduled", "Assigned To", "Actions"]}
          empty={filtered.length === 0}
        >
          {filtered.map(d => (
            <TR key={d.id}>
              <TD>
                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {d.reference}
                </span>
              </TD>
              <TD>
                <span className="font-semibold text-slate-800 dark:text-white">{d.customer_name}</span>
              </TD>
              <TD className="max-w-[180px] text-xs text-slate-500">
                {truncate(d.address)}
              </TD>
              <TD><Badge status={d.status} /></TD>
              <TD className="text-xs text-slate-400">{fmtDate(d.scheduled_date)}</TD>
              <TD className="text-xs text-slate-500">{d.assigned_to ?? "—"}</TD>
              <TD>
                <div className="flex items-center gap-1">
                  <Btn variant="ghost" size="sm" onClick={() => { setSelected(d); setEditStatus(d.status); }}>
                    <Eye size={14} />
                  </Btn>
                  <Btn variant="ghost" size="sm" onClick={() => setConfirmId(d.id)}>
                    <Trash2 size={14} className="text-red-400" />
                  </Btn>
                </div>
              </TD>
            </TR>
          ))}
        </Table>
      </Card>

      {/* Add Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New Delivery" size="lg">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Reference" required>
              <input className={inp} value={form.reference} onChange={e => setForm(f => ({ ...f, reference: e.target.value }))} required />
            </Field>
            <Field label="Tracking Number">
              <input className={inp} value={form.tracking_number} onChange={e => setForm(f => ({ ...f, tracking_number: e.target.value }))} placeholder="Courier tracking #" />
            </Field>
          </div>
          <Field label="Customer Name" required>
            <input className={inp} value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} placeholder="Recipient name" required />
          </Field>
          <Field label="Delivery Address" required>
            <textarea className={inp + " resize-none"} rows={2} value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Full delivery address" required />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Status">
              <select className={sel} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {DELIVERY_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
            </Field>
            <Field label="Assigned To">
              <input className={inp} value={form.assigned_to} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))} placeholder="Driver or courier name" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Scheduled Date">
              <input className={inp} type="date" value={form.scheduled_date} onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))} />
            </Field>
            <Field label="Delivered Date">
              <input className={inp} type="date" value={form.delivered_date} onChange={e => setForm(f => ({ ...f, delivered_date: e.target.value }))} />
            </Field>
          </div>
          <Field label="Notes">
            <textarea className={inp + " resize-none"} rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes…" />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Btn>
            <Btn type="submit" disabled={saving}>{saving ? "Saving…" : "Create Delivery"}</Btn>
          </div>
        </form>
      </Modal>

      {/* Detail Drawer */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Delivery ${selected?.reference ?? ""}`} size="lg">
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-700/40">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Customer</p>
                <p className="mt-1 font-semibold text-slate-800 dark:text-white">{selected.customer_name}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Tracking #</p>
                <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-300">{selected.tracking_number ?? "—"}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs font-bold text-slate-400 uppercase">Address</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{selected.address}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Assigned To</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{selected.assigned_to ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Scheduled Date</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{fmtDate(selected.scheduled_date)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Delivered Date</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{fmtDate(selected.delivered_date)}</p>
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
                    {DELIVERY_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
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

            <p className="text-xs text-slate-400">
              Note: Updating to "Delivered" will auto-set today's date as the delivered date if not already set.
            </p>

            <div className="flex justify-between pt-2">
              <Btn variant="danger" size="sm" onClick={() => { setConfirmId(selected.id); setSelected(null); }}>
                <Trash2 size={14} /> Delete Delivery
              </Btn>
              <Btn variant="secondary" onClick={() => setSelected(null)}>Close</Btn>
            </div>
          </div>
        )}
      </Modal>
    </PageWrap>
  );
}
