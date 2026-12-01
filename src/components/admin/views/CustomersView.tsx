"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate, fmtDateTime, genRef, statusLabel } from "@/lib/utils";
import {
  Badge, Modal, Toast, Field, inp, sel, Table, TR, TD,
  Confirm, Spinner, Empty, SearchInput, Btn, PageWrap, Card, CardHeader,
} from "../UI";
import { Plus, Pencil, Trash2 } from "lucide-react";

type Customer = {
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

export default function CustomersView() {
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [data, setData]           = useState<Customer[]>([]);
  const [search, setSearch]       = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing]     = useState<Customer | null>(null);
  const [form, setForm]           = useState({ ...EMPTY_FORM });
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [toast, setToast]         = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const db = createClient();

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data: rows } = await db.from("customers").select("*").order("name");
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

  function openEdit(c: Customer) {
    setEditing(c);
    setForm({
      name:    c.name,
      company: c.company ?? "",
      email:   c.email ?? "",
      phone:   c.phone ?? "",
      address: c.address ?? "",
      city:    c.city ?? "",
      notes:   c.notes ?? "",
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
      const { error } = await db.from("customers").update(payload).eq("id", editing.id);
      if (error) { showToast(error.message, "error"); setSaving(false); return; }
      showToast("Customer updated.");
    } else {
      const { error } = await db.from("customers").insert(payload);
      if (error) { showToast(error.message, "error"); setSaving(false); return; }
      showToast("Customer added.");
    }
    setSaving(false);
    setModalOpen(false);
    load();
  }

  async function handleDelete() {
    if (!confirmId) return;
    const { error } = await db.from("customers").delete().eq("id", confirmId);
    setConfirmId(null);
    if (error) { showToast(error.message, "error"); return; }
    showToast("Customer deleted.");
    load();
  }

  const filtered = data.filter(c => {
    const q = search.toLowerCase();
    return !q
      || c.name.toLowerCase().includes(q)
      || (c.email ?? "").toLowerCase().includes(q);
  });

  return (
    <PageWrap>
      <Card>
        <CardHeader
          title="Customers"
          sub={`${data.length} customers`}
          actions={
            <>
              <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email…" />
              <Btn onClick={openAdd}><Plus size={15} /> Add Customer</Btn>
            </>
          }
        />

        {loading ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <Empty message={search ? "No customers match your search." : "No customers yet."} />
        ) : (
          <Table headers={["Name", "Company", "Email", "Phone", "City", ""]}>
            {filtered.map(c => (
              <TR key={c.id}>
                <TD><span className="font-semibold">{c.name}</span></TD>
                <TD>{c.company ?? <span className="text-slate-400">—</span>}</TD>
                <TD>{c.email ?? <span className="text-slate-400">—</span>}</TD>
                <TD>{c.phone ?? <span className="text-slate-400">—</span>}</TD>
                <TD>{c.city ?? <span className="text-slate-400">—</span>}</TD>
                <TD className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Btn variant="ghost" size="sm" onClick={() => openEdit(c)}>
                      <Pencil size={13} />
                    </Btn>
                    <Btn variant="ghost" size="sm" onClick={() => setConfirmId(c.id)}>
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
        title={editing ? "Edit Customer" : "Add Customer"}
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
            <Btn type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save Changes" : "Add Customer"}</Btn>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <Confirm
        open={!!confirmId}
        message="Delete this customer? Their order history will be retained."
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />

      {/* Toast */}
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </PageWrap>
  );
}
