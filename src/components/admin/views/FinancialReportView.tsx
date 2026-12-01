"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate } from "@/lib/utils";
import {
  StatCard, Badge, Table, TR, TD, Spinner, Btn,
  PageWrap, Card, CardHeader, Field, inp, sel,
} from "../UI";
import { Download, DollarSign, CreditCard, TrendingUp } from "lucide-react";

type Invoice = {
  id: string;
  invoice_number: string;
  customer_name: string;
  total_amount: number;
  amount_paid: number;
  status: string;
  due_date: string | null;
  created_at: string;
};

export default function FinancialReportView() {
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const { data } = await db
      .from("invoices")
      .select("id, invoice_number, customer_name, total_amount, amount_paid, status, due_date, created_at")
      .order("created_at", { ascending: false });
    setInvoices((data as Invoice[]) ?? []);
    setLoading(false);
  }

  const filtered = invoices.filter(inv => {
    if (statusFilter && inv.status !== statusFilter) return false;
    if (dateFrom && inv.created_at < dateFrom) return false;
    if (dateTo && inv.created_at > dateTo + "T23:59:59") return false;
    return true;
  });

  const totalInvoiced = filtered.reduce((sum, inv) => sum + Number(inv.total_amount), 0);
  const totalCollected = filtered
    .filter(inv => inv.status === "paid")
    .reduce((sum, inv) => sum + Number(inv.total_amount), 0);
  const outstanding = totalInvoiced - totalCollected;

  function exportCSV() {
    const header = [
      "Invoice Number", "Customer", "Total Amount", "Amount Paid",
      "Status", "Due Date", "Created At",
    ];
    const rows = filtered.map(inv => [
      inv.invoice_number,
      inv.customer_name,
      inv.total_amount.toString(),
      inv.amount_paid.toString(),
      inv.status,
      fmtDate(inv.due_date),
      fmtDate(inv.created_at),
    ]);
    const csv = [header, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `financial-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <Spinner />;

  const INVOICE_STATUSES = ["draft", "sent", "paid", "partial", "overdue", "cancelled"];

  return (
    <PageWrap>
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Invoiced"
          value={fmt(totalInvoiced)}
          icon={DollarSign}
          color="bg-blue-50 text-blue-600"
          sub="All invoices"
        />
        <StatCard
          label="Total Collected"
          value={fmt(totalCollected)}
          icon={TrendingUp}
          color="bg-green-50 text-green-600"
          sub="Paid invoices"
        />
        <StatCard
          label="Outstanding"
          value={fmt(outstanding)}
          icon={CreditCard}
          color={outstanding > 0 ? "bg-red-50 text-red-600" : "bg-slate-50 text-slate-500"}
          sub="Unpaid balance"
        />
      </div>

      {/* Filters + Table */}
      <Card>
        <CardHeader
          title="Financial Report"
          sub={`${filtered.length} invoice${filtered.length !== 1 ? "s" : ""}`}
          actions={
            <Btn variant="secondary" size="sm" onClick={exportCSV}>
              <Download size={14} /> Export CSV
            </Btn>
          }
        />

        {/* Filters */}
        <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-6 py-4 dark:border-slate-700">
          <Field label="From Date">
            <input
              className={inp + " w-40"}
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
            />
          </Field>
          <Field label="To Date">
            <input
              className={inp + " w-40"}
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
            />
          </Field>
          <Field label="Status">
            <select
              className={sel + " w-44"}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              {INVOICE_STATUSES.map(s => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </Field>
          {(dateFrom || dateTo || statusFilter) && (
            <Btn
              variant="ghost"
              size="sm"
              onClick={() => { setDateFrom(""); setDateTo(""); setStatusFilter(""); }}
            >
              Clear filters
            </Btn>
          )}
        </div>

        <Table
          headers={[
            "Invoice #", "Customer", "Total Amount", "Amount Paid",
            "Status", "Due Date",
          ]}
          empty={filtered.length === 0}
        >
          {filtered.map(inv => {
            const balance = Number(inv.total_amount) - Number(inv.amount_paid);
            return (
              <TR key={inv.id}>
                <TD>
                  <span className="font-mono text-xs text-slate-500">{inv.invoice_number}</span>
                </TD>
                <TD>
                  <span className="font-semibold text-slate-800 dark:text-white">{inv.customer_name}</span>
                </TD>
                <TD>
                  <span className="font-bold text-slate-800 dark:text-white">{fmt(Number(inv.total_amount))}</span>
                </TD>
                <TD>
                  <div>
                    <span className="font-semibold text-green-600">{fmt(Number(inv.amount_paid))}</span>
                    {balance > 0 && (
                      <p className="text-[10px] text-slate-400">Balance: {fmt(balance)}</p>
                    )}
                  </div>
                </TD>
                <TD>
                  <Badge status={inv.status} />
                </TD>
                <TD className="whitespace-nowrap text-xs text-slate-400">
                  {fmtDate(inv.due_date)}
                </TD>
              </TR>
            );
          })}
        </Table>
      </Card>
    </PageWrap>
  );
}
