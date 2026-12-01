"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Toast, Field, inp, Btn, PageWrap, Card, CardHeader, Spinner } from "../UI";
import { Save } from "lucide-react";

type Settings = {
  id?: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  tax_id: string;
  currency: string;
  invoice_prefix: string;
  quote_prefix: string;
  po_prefix: string;
  payment_terms: string;
};

type ToastState = { msg: string; type: "success" | "error" | "info" } | null;

const DEFAULTS: Settings = {
  name: "",
  address: "",
  phone: "",
  email: "",
  tax_id: "",
  currency: "PHP",
  invoice_prefix: "INV",
  quote_prefix: "QUO",
  po_prefix: "PO",
  payment_terms: "",
};

export default function CompanySettingsView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Settings>(DEFAULTS);
  const [toast, setToast] = useState<ToastState>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const { data } = await db
      .from("company_settings")
      .select("id, name, address, phone, email, tax_id, currency, invoice_prefix, quote_prefix, po_prefix, payment_terms")
      .single();
    if (data) {
      setForm({
        id: data.id,
        name: data.name ?? "",
        address: data.address ?? "",
        phone: data.phone ?? "",
        email: data.email ?? "",
        tax_id: data.tax_id ?? "",
        currency: data.currency ?? "PHP",
        invoice_prefix: data.invoice_prefix ?? "INV",
        quote_prefix: data.quote_prefix ?? "QUO",
        po_prefix: data.po_prefix ?? "PO",
        payment_terms: data.payment_terms ?? "",
      });
    }
    setLoading(false);
  }

  function set(field: keyof Settings) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm(prev => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const db = createClient();

    const payload = {
      name: form.name,
      address: form.address || null,
      phone: form.phone || null,
      email: form.email || null,
      tax_id: form.tax_id || null,
      currency: form.currency,
      invoice_prefix: form.invoice_prefix,
      quote_prefix: form.quote_prefix,
      po_prefix: form.po_prefix,
      payment_terms: form.payment_terms || null,
      updated_at: new Date().toISOString(),
    };

    let error;
    if (form.id) {
      ({ error } = await db
        .from("company_settings")
        .update(payload)
        .eq("id", form.id));
    } else {
      ({ error } = await db
        .from("company_settings")
        .insert(payload));
    }

    if (error) {
      showToast("Failed to save settings.", "error");
    } else {
      showToast("Company settings saved.", "success");
      load();
    }
    setSaving(false);
  }

  function showToast(msg: string, type: "success" | "error" | "info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      <form onSubmit={handleSubmit}>
        {/* Company Info */}
        <Card className="mb-5">
          <CardHeader title="Company Information" sub="Basic company details used on documents" />
          <div className="grid gap-4 p-6 sm:grid-cols-2">
            <Field label="Company Name" required>
              <input className={inp} type="text" value={form.name} onChange={set("name")} placeholder="JNC International Trading" required />
            </Field>
            <Field label="Email">
              <input className={inp} type="email" value={form.email} onChange={set("email")} placeholder="info@company.com" />
            </Field>
            <Field label="Phone">
              <input className={inp} type="text" value={form.phone} onChange={set("phone")} placeholder="+63 2 1234 5678" />
            </Field>
            <Field label="Tax ID / TIN">
              <input className={inp} type="text" value={form.tax_id} onChange={set("tax_id")} placeholder="000-000-000-000" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Address">
                <textarea
                  className={inp + " min-h-[72px] resize-y"}
                  value={form.address}
                  onChange={set("address")}
                  placeholder="Full business address"
                />
              </Field>
            </div>
          </div>
        </Card>

        {/* Document Settings */}
        <Card className="mb-5">
          <CardHeader title="Document Settings" sub="Prefixes and defaults used when generating references" />
          <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Currency">
              <input className={inp} type="text" value={form.currency} onChange={set("currency")} placeholder="PHP" maxLength={5} />
            </Field>
            <Field label="Invoice Prefix">
              <input className={inp} type="text" value={form.invoice_prefix} onChange={set("invoice_prefix")} placeholder="INV" maxLength={10} />
            </Field>
            <Field label="Quotation Prefix">
              <input className={inp} type="text" value={form.quote_prefix} onChange={set("quote_prefix")} placeholder="QUO" maxLength={10} />
            </Field>
            <Field label="Purchase Order Prefix">
              <input className={inp} type="text" value={form.po_prefix} onChange={set("po_prefix")} placeholder="PO" maxLength={10} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Default Payment Terms">
                <input
                  className={inp}
                  type="text"
                  value={form.payment_terms}
                  onChange={set("payment_terms")}
                  placeholder="e.g. Net 30 days"
                />
              </Field>
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <Btn type="submit" disabled={saving}>
            <Save size={16} />
            {saving ? "Saving…" : "Save Settings"}
          </Btn>
        </div>
      </form>
    </PageWrap>
  );
}
