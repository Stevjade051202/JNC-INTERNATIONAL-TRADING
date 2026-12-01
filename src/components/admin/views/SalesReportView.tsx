"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDate } from "@/lib/utils";
import {
  StatCard, Badge, Table, TR, TD, Spinner, Btn,
  PageWrap, Card, CardHeader, Field, inp, sel,
} from "../UI";
import { Download, TrendingUp, ShoppingCart, DollarSign } from "lucide-react";

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  total_amount: number;
  status: string;
  created_at: string;
};

export default function SalesReportView() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const { data } = await db
      .from("orders")
      .select("id, order_number, customer_name, total_amount, status, created_at")
      .order("created_at", { ascending: false });
    setOrders((data as Order[]) ?? []);
    setLoading(false);
  }

  const filtered = orders.filter(o => {
    if (statusFilter && o.status !== statusFilter) return false;
    if (dateFrom && o.created_at < dateFrom) return false;
    if (dateTo && o.created_at > dateTo + "T23:59:59") return false;
    return true;
  });

  const totalOrders = filtered.length;
  const totalRevenue = filtered
    .filter(o => o.status === "delivered")
    .reduce((sum, o) => sum + Number(o.total_amount), 0);
  const pendingOrders = filtered.filter(o => o.status === "pending").length;

  function exportCSV() {
    const header = ["Order Number", "Customer", "Total Amount", "Status", "Date"];
    const rows = filtered.map(o => [
      o.order_number,
      o.customer_name,
      o.total_amount.toString(),
      o.status,
      fmtDate(o.created_at),
    ]);
    const csv = [header, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <Spinner />;

  const ORDER_STATUSES = [
    "pending", "reviewing", "approved", "processing",
    "ready", "shipped", "delivered", "cancelled",
  ];

  return (
    <PageWrap>
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Orders"
          value={totalOrders}
          icon={ShoppingCart}
          color="bg-blue-50 text-blue-600"
          sub="In current filter"
        />
        <StatCard
          label="Revenue (Delivered)"
          value={fmt(totalRevenue)}
          icon={DollarSign}
          color="bg-green-50 text-green-600"
          sub="Delivered orders only"
        />
        <StatCard
          label="Pending Orders"
          value={pendingOrders}
          icon={TrendingUp}
          color="bg-amber-50 text-amber-600"
          sub="Awaiting action"
        />
      </div>

      {/* Filters + Table */}
      <Card>
        <CardHeader
          title="Sales Report"
          sub={`${filtered.length} order${filtered.length !== 1 ? "s" : ""}`}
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
              {ORDER_STATUSES.map(s => (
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
          headers={["Order #", "Customer", "Total Amount", "Status", "Date"]}
          empty={filtered.length === 0}
        >
          {filtered.map(o => (
            <TR key={o.id}>
              <TD>
                <span className="font-mono text-xs text-slate-500">{o.order_number}</span>
              </TD>
              <TD>
                <span className="font-semibold text-slate-800 dark:text-white">{o.customer_name}</span>
              </TD>
              <TD>
                <span className="font-bold text-slate-800 dark:text-white">{fmt(Number(o.total_amount))}</span>
              </TD>
              <TD>
                <Badge status={o.status} />
              </TD>
              <TD className="whitespace-nowrap text-xs text-slate-400">
                {fmtDate(o.created_at)}
              </TD>
            </TR>
          ))}
        </Table>
      </Card>
    </PageWrap>
  );
}
