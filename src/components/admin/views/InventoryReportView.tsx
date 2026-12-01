"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt } from "@/lib/utils";
import {
  StatCard, Badge, Table, TR, TD, Spinner, Btn,
  PageWrap, Card, CardHeader,
} from "../UI";
import { Download, Package, AlertTriangle, DollarSign } from "lucide-react";

type Product = {
  id: string;
  code: string;
  name: string;
  unit: string;
  current_stock: number;
  min_stock: number;
  purchase_cost: number;
  selling_price: number;
  status: string;
};

export default function InventoryReportView() {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const { data } = await db
      .from("erp_products")
      .select("id, code, name, unit, current_stock, min_stock, purchase_cost, selling_price, status")
      .order("name", { ascending: true });
    setProducts((data as Product[]) ?? []);
    setLoading(false);
  }

  const totalProducts = products.length;
  const totalStockValue = products.reduce(
    (sum, p) => sum + Number(p.current_stock) * Number(p.purchase_cost),
    0,
  );
  const lowStockCount = products.filter(
    p => p.min_stock > 0 && p.current_stock <= p.min_stock,
  ).length;

  function exportCSV() {
    const header = ["Code", "Name", "Unit", "Current Stock", "Purchase Cost", "Selling Price", "Stock Value", "Status"];
    const rows = products.map(p => [
      p.code,
      p.name,
      p.unit,
      p.current_stock.toString(),
      p.purchase_cost.toString(),
      p.selling_price.toString(),
      (Number(p.current_stock) * Number(p.purchase_cost)).toFixed(2),
      p.status,
    ]);
    const csv = [header, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inventory-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Products"
          value={totalProducts}
          icon={Package}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Total Stock Value"
          value={fmt(totalStockValue)}
          icon={DollarSign}
          color="bg-green-50 text-green-600"
          sub="At purchase cost"
        />
        <StatCard
          label="Low Stock Items"
          value={lowStockCount}
          icon={AlertTriangle}
          color="bg-amber-50 text-amber-600"
          sub="At or below minimum"
        />
      </div>

      {/* Table */}
      <Card>
        <CardHeader
          title="Inventory Report"
          sub={`${totalProducts} product${totalProducts !== 1 ? "s" : ""}`}
          actions={
            <Btn variant="secondary" size="sm" onClick={exportCSV}>
              <Download size={14} /> Export CSV
            </Btn>
          }
        />
        <Table
          headers={[
            "Code", "Name", "Unit", "Stock",
            "Purchase Cost", "Selling Price", "Stock Value", "Status",
          ]}
          empty={products.length === 0}
        >
          {products.map(p => {
            const stockValue = Number(p.current_stock) * Number(p.purchase_cost);
            const isLow = p.min_stock > 0 && p.current_stock <= p.min_stock;
            return (
              <TR key={p.id}>
                <TD>
                  <span className="font-mono text-xs text-slate-500">{p.code}</span>
                </TD>
                <TD>
                  <span className="font-semibold text-slate-800 dark:text-white">{p.name}</span>
                </TD>
                <TD>{p.unit}</TD>
                <TD>
                  <span className={isLow ? "font-bold text-amber-600" : ""}>
                    {p.current_stock}
                    {p.current_stock === 0 && (
                      <span className="ml-1.5 inline-block rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">OUT</span>
                    )}
                  </span>
                </TD>
                <TD>{fmt(Number(p.purchase_cost))}</TD>
                <TD>{fmt(Number(p.selling_price))}</TD>
                <TD>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {fmt(stockValue)}
                  </span>
                </TD>
                <TD>
                  <Badge status={p.status} />
                </TD>
              </TR>
            );
          })}
        </Table>
      </Card>
    </PageWrap>
  );
}
