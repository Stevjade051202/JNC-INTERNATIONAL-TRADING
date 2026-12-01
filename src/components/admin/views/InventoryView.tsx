"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmt, fmtDateTime } from "@/lib/utils";
import { StatCard, Card, CardHeader, Table, TR, TD, Spinner, Badge } from "../UI";
import { Package, AlertTriangle, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";

type Product = {
  id: string;
  code: string;
  name: string;
  unit: string;
  current_stock: number;
  min_stock: number;
  max_stock: number;
  purchase_cost: number;
  status: string;
  categories: { name: string } | null;
};

export default function InventoryView() {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const { data, error } = await db
      .from("erp_products")
      .select("id, code, name, unit, current_stock, min_stock, max_stock, purchase_cost, status, categories(name)")
      .order("name", { ascending: true });

    if (!error) setProducts((data as any[]) ?? []);
    setLoading(false);
  }

  const totalProducts = products.length;
  const totalStockValue = products.reduce((sum, p) => sum + p.current_stock * Number(p.purchase_cost), 0);
  const lowStockCount = products.filter(p => p.min_stock > 0 && p.current_stock <= p.min_stock).length;
  const outOfStockCount = products.filter(p => p.current_stock === 0).length;

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6 p-6">
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Products"
          value={totalProducts}
          icon={Package}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Total Stock Value"
          value={fmt(totalStockValue)}
          icon={ArrowDownToLine}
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
        <StatCard
          label="Out of Stock"
          value={outOfStockCount}
          icon={ArrowUpFromLine}
          color="bg-red-50 text-red-600"
          sub="Zero units remaining"
        />
      </div>

      {/* Products Table */}
      <Card>
        <CardHeader
          title="All Products"
          sub={`${totalProducts} product${totalProducts !== 1 ? "s" : ""}`}
        />
        <Table
          headers={["Code", "Name", "Category", "Unit", "Current Stock", "Min Stock", "Max Stock", "Status"]}
          empty={products.length === 0}
        >
          {products.map(p => {
            const isLow = p.current_stock <= p.min_stock && p.min_stock > 0;
            const isOut = p.current_stock === 0;
            const stockClass = isOut
              ? "font-bold text-red-600"
              : isLow
              ? "font-bold text-amber-600"
              : "";
            return (
              <TR key={p.id}>
                <TD>
                  <span className="font-mono text-xs text-slate-500">{p.code}</span>
                </TD>
                <TD>
                  <span className="font-semibold text-slate-800 dark:text-white">{p.name}</span>
                </TD>
                <TD>{p.categories?.name ?? <span className="text-slate-400">—</span>}</TD>
                <TD>{p.unit}</TD>
                <TD className={stockClass}>
                  {p.current_stock}
                  {isOut && (
                    <span className="ml-1.5 inline-block rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                      OUT
                    </span>
                  )}
                </TD>
                <TD>{p.min_stock}</TD>
                <TD>{p.max_stock}</TD>
                <TD>
                  <Badge status={p.status} />
                </TD>
              </TR>
            );
          })}
        </Table>
      </Card>
    </div>
  );
}
