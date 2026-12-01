"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate, fmtDateTime, genRef, statusLabel } from "@/lib/utils";
import {
  Badge, Modal, Toast, Field, inp, sel, Table, TR, TD,
  Confirm, Spinner, Empty, SearchInput, Btn, PageWrap, Card, CardHeader,
} from "../UI";
import { Plus, Pencil, Trash2 } from "lucide-react";

type Brand = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
};

const EMPTY_FORM = { name: "", description: "" };

export default function BrandsView() {
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [data, setData]           = useState<Brand[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing]     = useState<Brand | null>(null);
  const [form, setForm]           = useState({ ...EMPTY_FORM });
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [toast, setToast]         = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const db = createClient();

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data: rows } = await db.from("brands").select("*").order("name");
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

  function openEdit(b: Brand) {
    setEditing(b);
    setForm({ name: b.name, description: b.description ?? "" });
    setModalOpen(true);
  }

  function set(key: keyof typeof EMPTY_FORM, value: string) {
    setForm(f => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name:        form.name.trim(),
      description: form.description.trim() || null,
    };
    if (editing) {
      const { error } = await db.from("brands").update(payload).eq("id", editing.id);
      if (error) { showToast(error.message, "error"); setSaving(false); return; }
      showToast("Brand updated.");
    } else {
      const { error } = await db.from("brands").insert(payload);
      if (error) { showToast(error.message, "error"); setSaving(false); return; }
      showToast("Brand added.");
    }
    setSaving(false);
    setModalOpen(false);
    load();
  }

  async function handleDelete() {
    if (!confirmId) return;
    const { error } = await db.from("brands").delete().eq("id", confirmId);
    setConfirmId(null);
    if (error) { showToast(error.message, "error"); return; }
    showToast("Brand deleted.");
    load();
  }

  return (
    <PageWrap>
      <Card>
        <CardHeader
          title="Brands"
          sub={`${data.length} brands`}
          actions={
            <Btn onClick={openAdd}><Plus size={15} /> Add Brand</Btn>
          }
        />

        {loading ? (
          <Spinner />
        ) : data.length === 0 ? (
          <Empty message="No brands yet." />
        ) : (
          <Table headers={["Name", "Description", "Created", ""]}>
            {data.map(b => (
              <TR key={b.id}>
                <TD><span className="font-semibold">{b.name}</span></TD>
                <TD>{b.description ?? <span className="text-slate-400">—</span>}</TD>
                <TD>{fmtDate(b.created_at)}</TD>
                <TD className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Btn variant="ghost" size="sm" onClick={() => openEdit(b)}>
                      <Pencil size={13} />
                    </Btn>
                    <Btn variant="ghost" size="sm" onClick={() => setConfirmId(b.id)}>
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
        title={editing ? "Edit Brand" : "Add Brand"}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="grid gap-4">
          <Field label="Name" required>
            <input
              className={inp}
              value={form.name}
              onChange={e => set("name", e.target.value)}
              placeholder="e.g. 3M"
              required
            />
          </Field>
          <Field label="Description">
            <textarea
              className={inp}
              rows={3}
              value={form.description}
              onChange={e => set("description", e.target.value)}
              placeholder="Optional description…"
            />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Btn>
            <Btn type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save Changes" : "Add Brand"}</Btn>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <Confirm
        open={!!confirmId}
        message="Delete this brand? Products linked to it will lose their brand association."
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />

      {/* Toast */}
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </PageWrap>
  );
}
