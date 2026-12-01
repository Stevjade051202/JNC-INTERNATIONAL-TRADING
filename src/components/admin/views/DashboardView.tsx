"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDateTime, statusLabel } from "@/lib/utils";
import { StatCard, Badge, Card, CardHeader, Spinner } from "../UI";
import {
  ShoppingCart, Users, Package, AlertTriangle,
  FileText, CreditCard, TrendingUp, DollarSign, ChevronRight,
} from "lucide-react";
import Link from "next/link";

export default function DashboardView() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    orders: 0, pendingOrders: 0, customers: 0, products: 0,
    lowStock: 0, pendingQuotes: 0, unpaidInvoices: 0, totalRevenue: 0, suppliers: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [recentInquiries, setRecentInquiries] = useState<any[]>([]);
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);

  useEffect(() => { load(); }, []);

  async function load() {
    const db = createClient();
    const [
      { count: orders },
      { count: pendingOrders },
      { count: customers },
      { count: products },
      { count: suppliers },
      { data: invoices },
      { data: ordersData },
      { data: inquiriesData },
      { data: logsData },
      { data: erpProducts },
    ] = await Promise.all([
      db.from("orders").select("*", { count: "exact", head: true }),
      db.from("orders").select("*", { count: "exact", head: true }).in("status", ["pending", "reviewing"]),
      db.from("customers").select("*", { count: "exact", head: true }),
      db.from("erp_products").select("*", { count: "exact", head: true }),
      db.from("suppliers").select("*", { count: "exact", head: true }),
      db.from("invoices").select("total_amount, amount_paid, status"),
      db.from("orders").select("*").order("created_at", { ascending: false }).limit(5),
      db.from("inquiries").select("*").order("created_at", { ascending: false }).limit(5),
      db.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(8),
      db.from("erp_products").select("*").filter("current_stock", "lte", "min_stock").gt("min_stock", 0).limit(5),
    ]);

    const totalRevenue = (invoices ?? []).filter(i => i.status === "paid").reduce((s: number, i: any) => s + Number(i.total_amount), 0);
    const unpaidInvoices = (invoices ?? []).filter(i => ["sent", "overdue", "partial"].includes(i.status)).length;
    const lowStock = (erpProducts ?? []).length;

    setStats({
      orders: orders ?? 0, pendingOrders: pendingOrders ?? 0,
      customers: customers ?? 0, products: products ?? 0,
      suppliers: suppliers ?? 0, lowStock, unpaidInvoices,
      pendingQuotes: 0, totalRevenue,
    });
    setRecentOrders(ordersData ?? []);
    setRecentInquiries(inquiriesData ?? []);
    setLowStockItems(erpProducts ?? []);
    setRecentLogs(logsData ?? []);
    setLoading(false);
  }

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6 p-6">
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Revenue" value={fmt(stats.totalRevenue)} icon={DollarSign} color="bg-green-50 text-green-600" sub="From paid invoices" />
        <StatCard label="Total Orders" value={stats.orders} icon={ShoppingCart} color="bg-blue-50 text-blue-600" sub={`${stats.pendingOrders} pending`} />
        <StatCard label="Customers" value={stats.customers} icon={Users} color="bg-purple-50 text-purple-600" />
        <StatCard label="Products" value={stats.products} icon={Package} color="bg-amber-50 text-amber-600" sub={`${stats.lowStock} low stock`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Suppliers" value={stats.suppliers} icon={TrendingUp} color="bg-indigo-50 text-indigo-600" />
        <StatCard label="Unpaid Invoices" value={stats.unpaidInvoices} icon={CreditCard} color="bg-orange-50 text-orange-600" />
        <StatCard label="Low Stock Items" value={stats.lowStock} icon={AlertTriangle} color="bg-red-50 text-red-600" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <Card>
          <CardHeader
            title="Recent Orders"
            actions={<Link href="/admin/orders" className="text-xs font-bold text-amber-600 hover:underline">View all</Link>}
          />
          <div className="divide-y divide-slate-50 dark:divide-slate-700">
            {recentOrders.length === 0 && <p className="p-6 text-center text-sm text-slate-400">No orders yet.</p>}
            {recentOrders.map(o => (
              <div key={o.id} className="flex items-center justify-between px-6 py-3">
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">{o.order_number}</p>
                  <p className="text-xs text-slate-400">{o.customer_name}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{fmt(o.total_amount)}</span>
                  <Badge status={o.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Recent Inquiries */}
        <Card>
          <CardHeader
            title="Recent Inquiries"
            actions={<Link href="/admin/quotations" className="text-xs font-bold text-amber-600 hover:underline">View all</Link>}
          />
          <div className="divide-y divide-slate-50 dark:divide-slate-700">
            {recentInquiries.length === 0 && <p className="p-6 text-center text-sm text-slate-400">No inquiries yet.</p>}
            {recentInquiries.map(i => (
              <div key={i.id} className="flex items-center justify-between px-6 py-3">
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">{i.customer_name}</p>
                  <p className="text-xs text-slate-400">{i.email}</p>
                </div>
                <Badge status={i.status} />
              </div>
            ))}
          </div>
        </Card>

        {/* Low Stock */}
        <Card>
          <CardHeader
            title="Low Stock Alerts"
            actions={<Link href="/admin/inventory/low-stock" className="text-xs font-bold text-amber-600 hover:underline">View all</Link>}
          />
          <div className="divide-y divide-slate-50 dark:divide-slate-700">
            {lowStockItems.length === 0 && <p className="p-6 text-center text-sm text-slate-400">No low stock items.</p>}
            {lowStockItems.map(p => (
              <div key={p.id} className="flex items-center justify-between px-6 py-3">
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">{p.name}</p>
                  <p className="text-xs text-slate-400">{p.code}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-red-600">{p.current_stock} {p.unit}</p>
                  <p className="text-xs text-slate-400">Min: {p.min_stock}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Activity Log */}
        <Card>
          <CardHeader
            title="Recent Activity"
            actions={<Link href="/admin/activity-logs" className="text-xs font-bold text-amber-600 hover:underline">View all</Link>}
          />
          <div className="divide-y divide-slate-50 dark:divide-slate-700">
            {recentLogs.length === 0 && <p className="p-6 text-center text-sm text-slate-400">No activity yet.</p>}
            {recentLogs.map(l => (
              <div key={l.id} className="px-6 py-3">
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  <span className="font-bold">{l.user_name}</span> {l.action}
                  {l.entity && <span className="text-slate-400"> · {l.entity}</span>}
                </p>
                <p className="text-xs text-slate-400">{fmtDateTime(l.created_at)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
