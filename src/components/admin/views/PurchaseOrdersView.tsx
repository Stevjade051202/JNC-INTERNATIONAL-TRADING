"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate, fmtDateTime, genRef, statusLabel } from "@/lib/utils";
import {
  Badge, Modal, Toast, Field, inp, sel, Table, TR, TD,
  Confirm, Spinner, Empty, SearchInput, Btn, PageWrap, Card, CardHeader,
} from "../UI";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";

type Supplier = { id: string; name: string; contact_person?: string | null };

type PurchaseOrder = {
  id: string;
  po_number: string;
  supplier_id: string | null;
  supplier_name: string;
  status: string;
  total_amount: number;
  notes: string | null;
  created_at: string;
};

type ToastState = { msg: string; type: "success" | "error" | "info" } | null;

const PO_STATUSES = ["draft", "pending", "approved", "ordered", "partial", "received", "cancelled"];

const BLANK_FORM = {
  po_number: "",
  supplier_id: "",
  supplier_name: "",
  status: "draft",
  total_amount: "",
  notes: "",
};

export default function PurchaseOrdersView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pos, setPOs] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [toast, setToast] = useState<ToastState>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ ...BLANK_FORM });

  const [selected, setSelected] = useState<PurchaseOrder | null>(null);
  const [editStatus, setEditStatus] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const [{ data: poData }, { data: supData }] = await Promise.all([
      db
        .from("purchase_orders")
        .select("id, po_number, supplier_id, supplier_name, status, total_amount, notes, created_at")
        .order("created_at", { ascending: false }),
      db
        .from("suppliers")
        .select("id, name, contact_person")
        .order("name", { ascending: true }),
    ]);
    setPOs((poData as PurchaseOrder[]) ?? []);
    setSuppliers((supData as Supplier[]) ?? []);
    setLoading(false);
  }

  function showToast(msg: string, type: "success" | "error" | "info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  function openAdd() {
    setForm({ ...BLANK_FORM, po_number: genRef("PO") });
    setAddOpen(true);
  }

  function handleSupplierChange(supplierId: string) {
    const sup = suppliers.find(s => s.id === supplierId);
    setForm(f => ({
      ...f,
      supplier_id: supplierId,
      supplier_name: sup?.name ?? f.supplier_name,
    }));
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const db = createClient();
    const { error } = await db.from("purchase_orders").insert({
      po_number: form.po_number,
      supplier_id: form.supplier_id || null,
      supplier_name: form.supplier_name.trim(),
      status: form.status,
      total_amount: parseFloat(form.total_amount) || 0,
      notes: form.notes.trim() || null,
    });
    if (error) {
      showToast("Failed to create purchase order.", "error");
    } else {
      showToast("Purchase order created.", "success");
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
      .from("purchase_orders")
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
    const { error } = await db.from("purchase_orders").delete().eq("id", id);
    if (error) {
      showToast("Failed to delete purchase order.", "error");
    } else {
      showToast("Purchase order deleted.", "success");
      if (selected?.id === id) setSelected(null);
      load();
    }
    setConfirmId(null);
  }

  const filtered = pos.filter(p => {
    const matchSearch =
      p.po_number.toLowerCase().includes(search.toLowerCase()) ||
      p.supplier_name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter ? p.status === statusFilter : true;
    return matchSearch && matchStatus;
  });

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <Confirm
        open={!!confirmId}
        message="Delete this purchase order? This action cannot be undone."
        onConfirm={() => confirmId && handleDelete(confirmId)}
        onCancel={() => setConfirmId(null)}
      />

      <Card>
        <CardHeader
          title="Purchase Orders"
          sub={`${filtered.length} purchase order${filtered.length !== 1 ? "s" : ""}`}
          actions={
            <Btn onClick={openAdd}>
              <Plus size={16} /> New PO
            </Btn>
          }
        />

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-6 py-3 dark:border-slate-700">
          <SearchInput value={search} onChange={setSearch} placeholder="Search PO # or supplier…" />
          <select
            className={sel + " max-w-[180px]"}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {PO_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
        </div>

        <Table
          headers={["PO #", "Supplier", "Total Amount", "Status", "Created", "Actions"]}
          empty={filtered.length === 0}
        >
          {filtered.map(po => (
            <TR key={po.id}>
              <TD>
                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {po.po_number}
                </span>
              </TD>
              <TD>
                <span className="font-semibold text-slate-800 dark:text-white">{po.supplier_name}</span>
              </TD>
              <TD className="font-semibold">{fmt(Number(po.total_amount))}</TD>
              <TD><Badge status={po.status} /></TD>
              <TD className="text-xs text-slate-400">{fmtDate(po.created_at)}</TD>
              <TD>
                <div className="flex items-center gap-1">
                  <Btn variant="ghost" size="sm" onClick={() => { setSelected(po); setEditStatus(po.status); }}>
                    <Eye size={14} />
                  </Btn>
                  <Btn variant="ghost" size="sm" onClick={() => setConfirmId(po.id)}>
                    <Trash2 size={14} className="text-red-400" />
                  </Btn>
                </div>
              </TD>
            </TR>
          ))}
        </Table>
      </Card>

      {/* Add Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New Purchase Order" size="md">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="PO Number" required>
              <input className={inp} value={form.po_number} onChange={e => setForm(f => ({ ...f, po_number: e.target.value }))} required />
            </Field>
            <Field label="Status">
              <select className={sel} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {PO_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Supplier">
            <select
              className={sel}
              value={form.supplier_id}
              onChange={e => handleSupplierChange(e.target.value)}
            >
              <option value="">Select a supplier…</option>
              {suppliers.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Supplier Name" required>
            <input
              className={inp}
              value={form.supplier_name}
              onChange={e => setForm(f => ({ ...f, supplier_name: e.target.value }))}
              placeholder="Supplier company name"
              required
            />
          </Field>
          <Field label="Total Amount">
            <input className={inp} type="number" min={0} step="0.01" value={form.total_amount} onChange={e => setForm(f => ({ ...f, total_amount: e.target.value }))} placeholder="0.00" />
          </Field>
          <Field label="Notes">
            <textarea className={inp + " resize-none"} rows={3} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes…" />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Btn>
            <Btn type="submit" disabled={saving}>{saving ? "Saving…" : "Create PO"}</Btn>
          </div>
        </form>
      </Modal>

      {/* Detail Drawer */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={`PO ${selected?.po_number ?? ""}`} size="lg">
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-700/40">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Supplier</p>
                <p className="mt-1 font-semibold text-slate-800 dark:text-white">{selected.supplier_name}</p>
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

            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Field label="Update Status">
                  <select className={sel} value={editStatus} onChange={e => setEditStatus(e.target.value)}>
                    {PO_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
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
                <Trash2 size={14} /> Delete PO
              </Btn>
              <Btn variant="secondary" onClick={() => setSelected(null)}>Close</Btn>
            </div>
          </div>
        )}
      </Modal>
    </PageWrap>
  );
}
