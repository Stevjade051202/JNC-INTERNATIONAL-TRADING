"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate, fmtDateTime, genRef, statusLabel } from "@/lib/utils";
import {
  Badge, Modal, Toast, Field, inp, sel, Table, TR, TD,
  Confirm, Spinner, Empty, SearchInput, Btn, PageWrap, Card, CardHeader,
} from "../UI";
import { Plus, Pencil, Trash2 } from "lucide-react";

type Supplier = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  notes: string | null;
  created_at: string;
};

const EMPTY_FORM = {
  name: "",
  company: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  notes: "",
};

export default function SuppliersView() {
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [data, setData]           = useState<Supplier[]>([]);
  const [search, setSearch]       = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing]     = useState<Supplier | null>(null);
  const [form, setForm]           = useState({ ...EMPTY_FORM });
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [toast, setToast]         = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const db = createClient();

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data: rows } = await db.from("suppliers").select("*").order("name");
    setData(rows ?? []);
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

  function openEdit(s: Supplier) {
    setEditing(s);
    setForm({
      name:    s.name,
      company: s.company ?? "",
      email:   s.email ?? "",
      phone:   s.phone ?? "",
      address: s.address ?? "",
      city:    s.city ?? "",
      notes:   s.notes ?? "",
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
      name:    form.name.trim(),
      company: form.company.trim() || null,
      email:   form.email.trim() || null,
      phone:   form.phone.trim() || null,
      address: form.address.trim() || null,
      city:    form.city.trim() || null,
      notes:   form.notes.trim() || null,
    };
    if (editing) {
      const { error } = await db.from("suppliers").update(payload).eq("id", editing.id);
      if (error) { showToast(error.message, "error"); setSaving(false); return; }
      showToast("Supplier updated.");
    } else {
      const { error } = await db.from("suppliers").insert(payload);
      if (error) { showToast(error.message, "error"); setSaving(false); return; }
      showToast("Supplier added.");
    }
    setSaving(false);
    setModalOpen(false);
    load();
  }

  async function handleDelete() {
    if (!confirmId) return;
    const { error } = await db.from("suppliers").delete().eq("id", confirmId);
    setConfirmId(null);
    if (error) { showToast(error.message, "error"); return; }
    showToast("Supplier deleted.");
    load();
  }

  const filtered = data.filter(s => {
    const q = search.toLowerCase();
    return !q
      || s.name.toLowerCase().includes(q)
      || (s.email ?? "").toLowerCase().includes(q);
  });

  return (
    <PageWrap>
      <Card>
        <CardHeader
          title="Suppliers"
          sub={`${data.length} suppliers`}
          actions={
            <>
              <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email…" />
              <Btn onClick={openAdd}><Plus size={15} /> Add Supplier</Btn>
            </>
          }
        />

        {loading ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <Empty message={search ? "No suppliers match your search." : "No suppliers yet."} />
        ) : (
          <Table headers={["Name", "Company", "Email", "Phone", "City", ""]}>
            {filtered.map(s => (
              <TR key={s.id}>
                <TD><span className="font-semibold">{s.name}</span></TD>
                <TD>{s.company ?? <span className="text-slate-400">—</span>}</TD>
                <TD>{s.email ?? <span className="text-slate-400">—</span>}</TD>
                <TD>{s.phone ?? <span className="text-slate-400">—</span>}</TD>
                <TD>{s.city ?? <span className="text-slate-400">—</span>}</TD>
                <TD className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Btn variant="ghost" size="sm" onClick={() => openEdit(s)}>
                      <Pencil size={13} />
                    </Btn>
                    <Btn variant="ghost" size="sm" onClick={() => setConfirmId(s.id)}>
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
        title={editing ? "Edit Supplier" : "Add Supplier"}
        size="md"
      >
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required>
              <input className={inp} value={form.name} onChange={e => set("name", e.target.value)} required />
            </Field>
            <Field label="Company">
              <input className={inp} value={form.company} onChange={e => set("company", e.target.value)} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email">
              <input className={inp} type="email" value={form.email} onChange={e => set("email", e.target.value)} />
            </Field>
            <Field label="Phone">
              <input className={inp} value={form.phone} onChange={e => set("phone", e.target.value)} />
            </Field>
          </div>
          <Field label="Address">
            <input className={inp} value={form.address} onChange={e => set("address", e.target.value)} />
          </Field>
          <Field label="City">
            <input className={inp} value={form.city} onChange={e => set("city", e.target.value)} />
          </Field>
          <Field label="Notes">
            <textarea className={inp} rows={3} value={form.notes} onChange={e => set("notes", e.target.value)} />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Btn>
            <Btn type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save Changes" : "Add Supplier"}</Btn>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <Confirm
        open={!!confirmId}
        message="Delete this supplier? Purchase orders linked to them will remain."
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />

      {/* Toast */}
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </PageWrap>
  );
}
