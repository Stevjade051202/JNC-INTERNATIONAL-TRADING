"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate, fmtDateTime, genRef, statusLabel } from "@/lib/utils";
import {
  Badge, Modal, Toast, Field, inp, sel, Table, TR, TD,
  Confirm, Spinner, Empty, SearchInput, Btn, PageWrap, Card, CardHeader,
} from "../UI";
import { Plus, Pencil, Trash2 } from "lucide-react";

type Employee = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  is_active: boolean;
  created_at: string;
};

const ROLES = [
  { value: "super_admin", label: "Super Admin" },
  { value: "admin",       label: "Admin" },
  { value: "sales",       label: "Sales" },
  { value: "warehouse",   label: "Warehouse" },
  { value: "accounting",  label: "Accounting" },
];

const EMPTY_FORM = {
  name:      "",
  email:     "",
  role:      "sales",
  phone:     "",
  is_active: "true",
};

export default function EmployeesView() {
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [data, setData]           = useState<Employee[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing]     = useState<Employee | null>(null);
  const [form, setForm]           = useState({ ...EMPTY_FORM });
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [toast, setToast]         = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const db = createClient();

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data: rows } = await db.from("employees").select("*").order("name");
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

  function openEdit(emp: Employee) {
    setEditing(emp);
    setForm({
      name:      emp.name,
      email:     emp.email,
      role:      emp.role,
      phone:     emp.phone ?? "",
      is_active: emp.is_active ? "true" : "false",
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
      name:      form.name.trim(),
      email:     form.email.trim(),
      role:      form.role,
      phone:     form.phone.trim() || null,
      is_active: form.is_active === "true",
    };
    if (editing) {
      const { error } = await db.from("employees").update(payload).eq("id", editing.id);
      if (error) { showToast(error.message, "error"); setSaving(false); return; }
      showToast("Employee updated.");
    } else {
      const { error } = await db.from("employees").insert(payload);
      if (error) { showToast(error.message, "error"); setSaving(false); return; }
      showToast("Employee added.");
    }
    setSaving(false);
    setModalOpen(false);
    load();
  }

  async function handleDelete() {
    if (!confirmId) return;
    const { error } = await db.from("employees").delete().eq("id", confirmId);
    setConfirmId(null);
    if (error) { showToast(error.message, "error"); return; }
    showToast("Employee deleted.");
    load();
  }

  return (
    <PageWrap>
      <Card>
        <CardHeader
          title="Employees"
          sub={`${data.length} employees`}
          actions={
            <Btn onClick={openAdd}><Plus size={15} /> Add Employee</Btn>
          }
        />

        {loading ? (
          <Spinner />
        ) : data.length === 0 ? (
          <Empty message="No employees yet." />
        ) : (
          <Table headers={["Name", "Email", "Role", "Phone", "Status", ""]}>
            {data.map(emp => (
              <TR key={emp.id}>
                <TD><span className="font-semibold">{emp.name}</span></TD>
                <TD className="text-slate-500">{emp.email}</TD>
                <TD><Badge status={emp.role} /></TD>
                <TD>{emp.phone ?? <span className="text-slate-400">—</span>}</TD>
                <TD>
                  <Badge status={emp.is_active ? "active" : "inactive"} />
                </TD>
                <TD className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Btn variant="ghost" size="sm" onClick={() => openEdit(emp)}>
                      <Pencil size={13} />
                    </Btn>
                    <Btn variant="ghost" size="sm" onClick={() => setConfirmId(emp.id)}>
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
        title={editing ? "Edit Employee" : "Add Employee"}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="grid gap-4">
          <Field label="Full Name" required>
            <input className={inp} value={form.name} onChange={e => set("name", e.target.value)} required />
          </Field>
          <Field label="Email" required>
            <input className={inp} type="email" value={form.email} onChange={e => set("email", e.target.value)} required />
          </Field>
          <Field label="Role" required>
            <select className={sel} value={form.role} onChange={e => set("role", e.target.value)}>
              {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </Field>
          <Field label="Phone">
            <input className={inp} value={form.phone} onChange={e => set("phone", e.target.value)} />
          </Field>
          <Field label="Status">
            <select className={sel} value={form.is_active} onChange={e => set("is_active", e.target.value)}>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Btn>
            <Btn type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save Changes" : "Add Employee"}</Btn>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <Confirm
        open={!!confirmId}
        message="Delete this employee record? This cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />

      {/* Toast */}
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </PageWrap>
  );
}
